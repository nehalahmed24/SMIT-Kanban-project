"use client";

import { useState, useRef, useEffect } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Pencil, Plus } from "lucide-react";
import type { Column } from "@/lib/board";
import { KanbanCard } from "./KanbanCard";

interface KanbanColumnProps {
  column: Column;
  index: number;
  onRename: (columnId: string, title: string) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
  onOpenAddCard: (columnId: string) => void;
}

/** Fixed board column with inline rename, droppable card list, and add trigger. */
export function KanbanColumn({
  column,
  index,
  onRename,
  onDeleteCard,
  onOpenAddCard,
}: KanbanColumnProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(column.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: "column", columnId: column.id },
  });

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  function startEditing() {
    setDraft(column.title);
    setIsEditing(true);
  }

  function commitRename() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== column.title) {
      onRename(column.id, trimmed);
    }
    setIsEditing(false);
  }

  function cancelRename() {
    setDraft(column.title);
    setIsEditing(false);
  }

  const isPrimaryAccent = index % 2 === 0;

  return (
    <section
      aria-label={column.title}
      data-testid={`column-${column.id}`}
      className={[
        "flex h-full min-h-[520px] flex-col rounded-2xl border p-3 transition-colors",
        isOver
          ? "border-[var(--accent-primary)] bg-[var(--accent-primary-tint)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-column)]",
      ].join(" ")}
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-1 pt-0.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor: isPrimaryAccent
                ? "var(--accent-primary)"
                : "var(--accent-secondary)",
            }}
          />
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitRename();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  cancelRename();
                }
              }}
              aria-label={`Column name for ${column.title}`}
              maxLength={40}
              className="w-full rounded-md border border-[var(--accent-primary)] bg-[var(--bg-card)] px-2 py-0.5 text-xs font-semibold tracking-wide text-[var(--text-primary)] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={startEditing}
              aria-label={`Rename ${column.title}`}
              className="group/title flex min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
            >
              <h2 className="truncate text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                {column.title}
              </h2>
              <Pencil
                className="h-3 w-3 shrink-0 text-[var(--text-secondary)] opacity-0 transition group-hover/title:opacity-100"
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        <span
          data-testid={`count-${column.id}`}
          className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] px-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]"
        >
          {column.cards.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        data-testid={`dropzone-${column.id}`}
        className="flex flex-1 flex-col gap-2.5"
      >
        <SortableContext
          items={column.cards.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.cards.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-center">
              <span className="text-xs text-[var(--text-secondary)]">
                Drop card here
              </span>
            </div>
          ) : (
            column.cards.map((card) => (
              <KanbanCard
                key={card.id}
                card={card}
                columnId={column.id}
                onDelete={onDeleteCard}
              />
            ))
          )}
        </SortableContext>
      </div>

      <button
        type="button"
        onClick={() => onOpenAddCard(column.id)}
        aria-label={`Add card to ${column.title}`}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card)] hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Add card</span>
      </button>
    </section>
  );
}
