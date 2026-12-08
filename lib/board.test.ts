import { describe, expect, it } from "vitest";
import {
  addCard,
  createInitialBoard,
  deleteCard,
  getInitials,
  moveCard,
  renameColumn,
} from "./board";

describe("board state logic", () => {
  it("creates five fixed columns populated with dummy cards", () => {
    const board = createInitialBoard();
    expect(board.columns).toHaveLength(5);
    expect(board.columns.map((c) => c.title)).toEqual([
      "Backlog",
      "Ready",
      "In Progress",
      "In Review",
      "Done",
    ]);
    for (const col of board.columns) {
      expect(col.cards.length).toBeGreaterThan(0);
      for (const card of col.cards) {
        expect(card.title).toBeTruthy();
        expect(card.details).toBeTruthy();
        expect(card.assignee).toBeTruthy();
      }
    }
  });

  it("returns independent board copies", () => {
    const a = createInitialBoard();
    const b = createInitialBoard();
    a.columns[0].cards[0].title = "Mutated";
    expect(b.columns[0].cards[0].title).not.toBe("Mutated");
  });

  it("renames a target column and trims whitespace", () => {
    const board = createInitialBoard();
    const updated = renameColumn(board, "col-backlog", "  Intake Queue  ");
    expect(updated.columns[0].title).toBe("Intake Queue");
    expect(updated.columns[1].title).toBe("Ready");
  });

  it("ignores blank column renames", () => {
    const board = createInitialBoard();
    const updated = renameColumn(board, "col-backlog", "   ");
    expect(updated).toBe(board);
    expect(updated.columns[0].title).toBe("Backlog");
  });

  it("adds a card with title, details, and responsible person", () => {
    const board = createInitialBoard();
    const updated = addCard(
      board,
      "col-ready",
      {
        title: "  Prepare release notes  ",
        details: "  Summarize breaking API updates.  ",
        assignee: "  Omar Farooq  ",
      },
      "card-new"
    );

    const readyCol = updated.columns.find((c) => c.id === "col-ready")!;
    const added = readyCol.cards[readyCol.cards.length - 1];
    expect(added).toEqual({
      id: "card-new",
      title: "Prepare release notes",
      details: "Summarize breaking API updates.",
      assignee: "Omar Farooq",
    });
  });

  it("ignores adding a card with an empty title and defaults blank assignee", () => {
    const board = createInitialBoard();
    expect(
      addCard(board, "col-ready", {
        title: "   ",
        details: "Some details",
        assignee: "Alex",
      })
    ).toBe(board);

    const updated = addCard(
      board,
      "col-ready",
      {
        title: "Investigate timeout",
        details: "",
        assignee: "   ",
      },
      "card-x"
    );
    const readyCol = updated.columns.find((c) => c.id === "col-ready")!;
    expect(readyCol.cards.at(-1)?.assignee).toBe("Unassigned");
  });

  it("deletes a card from its column", () => {
    const board = createInitialBoard();
    const initialCount = board.columns[0].cards.length;
    const targetId = board.columns[0].cards[0].id;
    const updated = deleteCard(board, "col-backlog", targetId);
    expect(updated.columns[0].cards).toHaveLength(initialCount - 1);
    expect(updated.columns[0].cards.some((c) => c.id === targetId)).toBe(false);
  });

  it("moves a card to an empty or populated column container", () => {
    let board = createInitialBoard();
    board = deleteCard(board, "col-review", "card-7");
    expect(board.columns[3].cards).toHaveLength(0);

    const moved = moveCard(board, "card-1", "col-review");
    expect(moved.columns[0].cards.some((c) => c.id === "card-1")).toBe(false);
    expect(moved.columns[3].cards.map((c) => c.id)).toEqual(["card-1"]);
  });

  it("moves a card over another card across columns", () => {
    const board = createInitialBoard();
    const moved = moveCard(board, "card-1", "card-4");
    expect(moved.columns[0].cards.map((c) => c.id)).toEqual(["card-2"]);
    expect(moved.columns[1].cards.map((c) => c.id)).toEqual([
      "card-3",
      "card-1",
      "card-4",
    ]);
  });

  it("reorders cards within the same column", () => {
    const board = createInitialBoard();
    const movedDown = moveCard(board, "card-1", "card-2");
    expect(movedDown.columns[0].cards.map((c) => c.id)).toEqual([
      "card-2",
      "card-1",
    ]);

    const movedUp = moveCard(movedDown, "card-1", "card-2");
    expect(movedUp.columns[0].cards.map((c) => c.id)).toEqual([
      "card-1",
      "card-2",
    ]);
  });

  it("returns original state on no-op or invalid move IDs", () => {
    const board = createInitialBoard();
    expect(moveCard(board, "card-1", "card-1")).toBe(board);
    expect(moveCard(board, "missing", "col-done")).toBe(board);
    expect(moveCard(board, "card-1", "missing")).toBe(board);
  });

  it("formats initials for single, multi-word, and blank names", () => {
    expect(getInitials("Nadia Rahman")).toBe("NR");
    expect(getInitials("Elena Maria Vance")).toBe("EV");
    expect(getInitials("Bilal")).toBe("BI");
    expect(getInitials("   ")).toBe("?");
  });
});
