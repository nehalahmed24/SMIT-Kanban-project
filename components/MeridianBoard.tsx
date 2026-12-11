"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { AlertCircle, LogOut } from "lucide-react";
import {
  addCard,
  createInitialBoard,
  deleteCard,
  moveCard,
  renameColumn,
  type BoardState,
  type Card,
  type NewCardInput,
  type ThemeMode,
} from "@/lib/board";
import {
  createCardInDb,
  deleteCardInDb,
  renameColumnInDb,
  syncMovedCardsInDb,
} from "@/lib/supabase/board-db";
import { createClient } from "@/lib/supabase/client";
import { AddCardModal } from "./AddCardModal";
import { CardSurface } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";
import { ThemeToggle } from "./ThemeToggle";

interface MeridianBoardProps {
  initialBoard?: BoardState;
  userId?: string;
  userEmail?: string;
  schemaMissing?: boolean;
  initialError?: string | null;
}

/** Single-board Kanban workspace for Meridian. */
export function MeridianBoard({
  initialBoard,
  userId,
  userEmail,
  schemaMissing = false,
  initialError = null,
}: MeridianBoardProps) {
  const [board, setBoard] = useState<BoardState>(
    () => initialBoard ?? createInitialBoard()
  );
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [addingToColumnId, setAddingToColumnId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(initialError);
  const dragStartBoardRef = useRef<BoardState | null>(null);

  const supabase = useMemo(
    () => (userId && !schemaMissing ? createClient() : null),
    [userId, schemaMissing]
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeCard: Card | null = useMemo(() => {
    if (!activeCardId) return null;
    for (const col of board.columns) {
      const found = col.cards.find((c) => c.id === activeCardId);
      if (found) return found;
    }
    return null;
  }, [activeCardId, board.columns]);

  const assigneeSuggestions = useMemo(() => {
    const names = new Set<string>();
    for (const col of board.columns) {
      for (const card of col.cards) {
        if (card.assignee) names.add(card.assignee);
      }
    }
    return Array.from(names).sort();
  }, [board.columns]);

  const addingColumn = useMemo(
    () => board.columns.find((c) => c.id === addingToColumnId) ?? null,
    [addingToColumnId, board.columns]
  );

  function handleDragStart(event: DragStartEvent) {
    dragStartBoardRef.current = board;
    setActiveCardId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    setBoard((prev) => {
      const sourceCol = prev.columns.find((col) =>
        col.cards.some((c) => c.id === activeId)
      );
      const destCol = prev.columns.find(
        (col) => col.id === overId || col.cards.some((c) => c.id === overId)
      );

      if (!sourceCol || !destCol || sourceCol.id === destCol.id) {
        return prev;
      }

      return moveCard(prev, activeId, overId);
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const beforeBoard = dragStartBoardRef.current ?? board;
    dragStartBoardRef.current = null;
    setActiveCardId(null);

    const activeId = String(active.id);
    const overId = over ? String(over.id) : null;
    const nextBoard =
      overId && activeId !== overId ? moveCard(board, activeId, overId) : board;

    if (nextBoard !== board) {
      setBoard(nextBoard);
    }

    if (supabase && userId) {
      setSyncError(null);
      void syncMovedCardsInDb(
        supabase,
        userId,
        beforeBoard.columns,
        nextBoard.columns
      ).catch((err: unknown) => {
        setSyncError(
          err instanceof Error ? err.message : "Failed to save card position."
        );
      });
    }
  }

  function handleDragCancel() {
    if (dragStartBoardRef.current) {
      setBoard(dragStartBoardRef.current);
      dragStartBoardRef.current = null;
    }
    setActiveCardId(null);
  }

  function handleRenameColumn(columnId: string, title: string) {
    const trimmed = title.trim();
    if (!trimmed) return;
    setBoard((prev) => renameColumn(prev, columnId, trimmed));

    if (supabase && userId) {
      setSyncError(null);
      void renameColumnInDb(supabase, userId, columnId, trimmed).catch(
        (err: unknown) => {
          setSyncError(
            err instanceof Error ? err.message : "Failed to rename column."
          );
        }
      );
    }
  }

  function handleDeleteCard(columnId: string, cardId: string) {
    const nextBoard = deleteCard(board, columnId, cardId);
    setBoard(nextBoard);

    if (supabase && userId) {
      const updatedCol = nextBoard.columns.find((c) => c.id === columnId);
      setSyncError(null);
      void deleteCardInDb(
        supabase,
        userId,
        cardId,
        updatedCol?.cards ?? []
      ).catch((err: unknown) => {
        setSyncError(
          err instanceof Error ? err.message : "Failed to delete card."
        );
      });
    }
  }

  function handleCreateCard(input: NewCardInput) {
    if (!addingToColumnId) return;
    const columnId = addingToColumnId;
    const targetCol = board.columns.find((c) => c.id === columnId);
    const position = targetCol?.cards.length ?? 0;
    const cardId = crypto.randomUUID();

    setBoard((prev) => addCard(prev, columnId, input, cardId));
    setAddingToColumnId(null);

    if (supabase && userId) {
      setSyncError(null);
      void createCardInDb(
        supabase,
        userId,
        columnId,
        cardId,
        input,
        position
      ).catch((err: unknown) => {
        setSyncError(
          err instanceof Error ? err.message : "Failed to create card."
        );
      });
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-xs"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="2" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                <rect x="6.5" y="2.5" width="3" height="7.5" rx="1" fill="currentColor" opacity="0.85" />
                <rect x="11" y="2.5" width="3" height="9.5" rx="1" fill="var(--accent-secondary)" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Meridian
              </h1>
              <p className="text-[11.5px] text-[var(--text-secondary)]">
                Delivery Board
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {userId && (
              <div className="flex items-center gap-2">
                {userEmail && (
                  <span className="hidden text-xs text-[var(--text-secondary)] sm:inline">
                    {userEmail}
                  </span>
                )}
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-xs transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </form>
              </div>
            )}
            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((prev) => (prev === "day" ? "night" : "day"))}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-7">
        {schemaMissing && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-[var(--accent-secondary-border)] bg-[var(--accent-secondary-tint)] px-4 py-3 text-xs text-[var(--text-primary)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                Supabase connected — database tables not created yet.
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                Run <code>supabase/schema.sql</code> in your Supabase Dashboard SQL Editor, then reload this page to persist columns and cards.
              </p>
            </div>
          </div>
        )}

        {syncError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-tint)] px-4 py-2.5 text-xs text-[var(--danger)]"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <DndContext
          id="meridian-kanban-board"
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="grid min-w-[1100px] grid-cols-5 gap-4 lg:min-w-0">
              {board.columns.map((column, index) => (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  index={index}
                  onRename={handleRenameColumn}
                  onDeleteCard={handleDeleteCard}
                  onOpenAddCard={setAddingToColumnId}
                />
              ))}
            </div>
          </div>

          <DragOverlay>
            {activeCard ? <CardSurface card={activeCard} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>

      {addingColumn && (
        <AddCardModal
          columnTitle={addingColumn.title}
          suggestions={assigneeSuggestions}
          onClose={() => setAddingToColumnId(null)}
          onSubmit={handleCreateCard}
        />
      )}
    </div>
  );
}
