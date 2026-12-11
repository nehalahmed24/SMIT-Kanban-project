import { describe, expect, it, vi } from "vitest";
import { loadOrSeedUserBoard, syncMovedCardsInDb } from "./board-db";
import type { Column } from "@/lib/board";

describe("board-db", () => {
  it("flags schemaMissing when Supabase returns PGRST205", async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: async () => ({
              data: null,
              error: {
                code: "PGRST205",
                message: "Could not find the table 'public.board_columns' in the schema cache",
              },
            }),
          }),
        }),
      }),
    };

    const result = await loadOrSeedUserBoard(
      fakeSupabase as never,
      "user-123"
    );

    expect(result.schemaMissing).toBe(true);
    expect(result.board.columns).toHaveLength(5);
  });

  it("persists only cards whose column or position changed on drag end", async () => {
    const eqUserMock = vi.fn().mockResolvedValue({ error: null });
    const eqIdMock = vi.fn(() => ({ eq: eqUserMock }));
    const updateMock = vi.fn(() => ({ eq: eqIdMock }));
    const fakeSupabase = {
      from: () => ({
        update: updateMock,
      }),
    };

    const before: Column[] = [
      {
        id: "col-1",
        title: "Backlog",
        cards: [
          { id: "c1", title: "One", details: "", assignee: "A" },
          { id: "c2", title: "Two", details: "", assignee: "B" },
        ],
      },
      {
        id: "col-2",
        title: "Ready",
        cards: [],
      },
    ];

    const after: Column[] = [
      {
        id: "col-1",
        title: "Backlog",
        cards: [{ id: "c2", title: "Two", details: "", assignee: "B" }],
      },
      {
        id: "col-2",
        title: "Ready",
        cards: [{ id: "c1", title: "One", details: "", assignee: "A" }],
      },
    ];

    await syncMovedCardsInDb(fakeSupabase as never, "user-1", before, after);

    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(updateMock).toHaveBeenCalledWith({ column_id: "col-1", position: 0 });
    expect(updateMock).toHaveBeenCalledWith({ column_id: "col-2", position: 0 });
  });
});
