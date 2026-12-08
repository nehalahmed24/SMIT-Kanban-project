"use client";

import { useEffect, useMemo, useState } from "react";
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
import { AddCardModal } from "./AddCardModal";
import { CardSurface } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";
import { ThemeToggle } from "./ThemeToggle";

/** Single-board Kanban workspace for Meridian. */
export function MeridianBoard() {
  const [board, setBoard] = useState<BoardState>(() => createInitialBoard());
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [addingToColumnId, setAddingToColumnId] = useState<string | null>(null);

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
    setActiveCardId(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    setBoard((prev) => moveCard(prev, activeId, overId));
  }

  function handleRenameColumn(columnId: string, title: string) {
    setBoard((prev) => renameColumn(prev, columnId, title));
  }

  function handleDeleteCard(columnId: string, cardId: string) {
    setBoard((prev) => deleteCard(prev, columnId, cardId));
  }

  function handleCreateCard(input: NewCardInput) {
    if (!addingToColumnId) return;
    setBoard((prev) => addCard(prev, addingToColumnId, input));
    setAddingToColumnId(null);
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

          <ThemeToggle
            theme={theme}
            onToggle={() => setTheme((prev) => (prev === "day" ? "night" : "day"))}
          />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-7">
        <DndContext
          id="meridian-kanban-board"
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveCardId(null)}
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
