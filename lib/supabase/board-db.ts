import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createInitialBoard,
  type BoardState,
  type Card,
  type Column,
  type NewCardInput,
} from "@/lib/board";

interface DbColumnRow {
  id: string;
  title: string;
  position: number;
}

interface DbCardRow {
  id: string;
  column_id: string;
  title: string;
  details: string;
  assignee: string;
  position: number;
}

export interface LoadBoardResult {
  board: BoardState;
  schemaMissing: boolean;
  errorMessage: string | null;
}

function isMissingSchemaError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (error.message?.includes("Could not find the table") ?? false)
  );
}

function mapRowsToBoard(
  columns: DbColumnRow[],
  cards: DbCardRow[]
): BoardState {
  const cardsByColumn = new Map<string, Card[]>();
  for (const row of cards) {
    const list = cardsByColumn.get(row.column_id) ?? [];
    list.push({
      id: row.id,
      title: row.title,
      details: row.details,
      assignee: row.assignee,
    });
    cardsByColumn.set(row.column_id, list);
  }

  return {
    columns: columns.map((col) => ({
      id: col.id,
      title: col.title,
      cards: cardsByColumn.get(col.id) ?? [],
    })),
  };
}

/**
 * Load the authenticated user's Kanban board from Supabase.
 * Seeds the five default columns and starter cards on first login.
 */
export async function loadOrSeedUserBoard(
  supabase: SupabaseClient,
  userId: string
): Promise<LoadBoardResult> {
  const { data: existingColumns, error: colError } = await supabase
    .from("board_columns")
    .select("id, title, position")
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (colError) {
    return {
      board: createInitialBoard(),
      schemaMissing: isMissingSchemaError(colError),
      errorMessage: colError.message,
    };
  }

  let columns: DbColumnRow[] = existingColumns ?? [];

  if (columns.length === 0) {
    const starter = createInitialBoard();
    const columnsToInsert = starter.columns.map((col, position) => ({
      user_id: userId,
      title: col.title,
      position,
    }));

    const { error: seedColError } = await supabase
      .from("board_columns")
      .upsert(columnsToInsert, {
        onConflict: "user_id,position",
        ignoreDuplicates: true,
      });

    if (seedColError) {
      return {
        board: starter,
        schemaMissing: isMissingSchemaError(seedColError),
        errorMessage: seedColError.message,
      };
    }

    const { data: seededColumns, error: refetchColError } = await supabase
      .from("board_columns")
      .select("id, title, position")
      .eq("user_id", userId)
      .order("position", { ascending: true });

    if (refetchColError || !seededColumns) {
      return {
        board: starter,
        schemaMissing: isMissingSchemaError(refetchColError),
        errorMessage: refetchColError?.message ?? "Failed to load seeded columns.",
      };
    }

    columns = seededColumns;

    // Seed starter cards only if the user currently has zero cards.
    const { count } = await supabase
      .from("board_cards")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    if ((count ?? 0) === 0) {
      const cardsToInsert = columns.flatMap((dbCol, colIndex) => {
        const templateCol = starter.columns[colIndex];
        if (!templateCol) return [];
        return templateCol.cards.map((card, cardIndex) => ({
          user_id: userId,
          column_id: dbCol.id,
          title: card.title,
          details: card.details,
          assignee: card.assignee,
          position: cardIndex,
        }));
      });

      if (cardsToInsert.length > 0) {
        const { error: seedCardError } = await supabase
          .from("board_cards")
          .insert(cardsToInsert);

        if (seedCardError) {
          return {
            board: starter,
            schemaMissing: isMissingSchemaError(seedCardError),
            errorMessage: seedCardError.message,
          };
        }
      }
    }
  }

  const { data: cards, error: cardError } = await supabase
    .from("board_cards")
    .select("id, column_id, title, details, assignee, position")
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (cardError) {
    return {
      board: mapRowsToBoard(columns, []),
      schemaMissing: isMissingSchemaError(cardError),
      errorMessage: cardError.message,
    };
  }

  return {
    board: mapRowsToBoard(columns, cards ?? []),
    schemaMissing: false,
    errorMessage: null,
  };
}

export async function renameColumnInDb(
  supabase: SupabaseClient,
  userId: string,
  columnId: string,
  title: string
) {
  const { error } = await supabase
    .from("board_columns")
    .update({ title })
    .eq("id", columnId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function createCardInDb(
  supabase: SupabaseClient,
  userId: string,
  columnId: string,
  cardId: string,
  input: NewCardInput,
  position: number
) {
  const { error } = await supabase.from("board_cards").insert({
    id: cardId,
    user_id: userId,
    column_id: columnId,
    title: input.title.trim(),
    details: input.details.trim(),
    assignee: input.assignee.trim() || "Unassigned",
    position,
  });

  if (error) throw new Error(error.message);
}

export async function deleteCardInDb(
  supabase: SupabaseClient,
  userId: string,
  cardId: string,
  remainingCards: Card[]
) {
  const { error } = await supabase
    .from("board_cards")
    .delete()
    .eq("id", cardId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);

  if (remainingCards.length > 0) {
    await Promise.all(
      remainingCards.map((card, index) =>
        supabase
          .from("board_cards")
          .update({ position: index })
          .eq("id", card.id)
          .eq("user_id", userId)
      )
    );
  }
}

/** Persist changed column assignments and positions after a drag-and-drop operation. */
export async function syncMovedCardsInDb(
  supabase: SupabaseClient,
  userId: string,
  beforeColumns: Column[],
  afterColumns: Column[]
) {
  const beforeLocations = new Map<string, { columnId: string; position: number }>();
  for (const col of beforeColumns) {
    col.cards.forEach((card, index) => {
      beforeLocations.set(card.id, { columnId: col.id, position: index });
    });
  }

  const updates: Array<{
    id: string;
    column_id: string;
    position: number;
  }> = [];

  for (const col of afterColumns) {
    col.cards.forEach((card, index) => {
      const prev = beforeLocations.get(card.id);
      if (!prev || prev.columnId !== col.id || prev.position !== index) {
        updates.push({
          id: card.id,
          column_id: col.id,
          position: index,
        });
      }
    });
  }

  if (updates.length === 0) return;

  const results = await Promise.all(
    updates.map((u) =>
      supabase
        .from("board_cards")
        .update({ column_id: u.column_id, position: u.position })
        .eq("id", u.id)
        .eq("user_id", userId)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    throw new Error(failed.error.message);
  }
}
