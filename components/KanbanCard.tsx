"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2 } from "lucide-react";
import { getInitials, type Card } from "@/lib/board";

interface KanbanCardProps {
  card: Card;
  columnId: string;
  onDelete: (columnId: string, cardId: string) => void;
  isOverlay?: boolean;
}

/** Presentational card used both inside columns and inside DragOverlay. */
export function CardSurface({
  card,
  onDelete,
  isDragging = false,
  isOverlay = false,
}: {
  card: Card;
  onDelete?: () => void;
  isDragging?: boolean;
  isOverlay?: boolean;
}) {
  return (
    <article
      data-testid={`card-${card.id}`}
      className={[
        "group relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 transition-all select-none",
        isOverlay
          ? "rotate-[1deg] border-[var(--accent-primary)] shadow-[var(--shadow-overlay)] cursor-grabbing"
          : "shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] cursor-grab active:cursor-grabbing",
        isDragging ? "opacity-30 ring-1 ring-[var(--accent-primary)]" : "",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold leading-snug text-[var(--text-primary)]">
          {card.title}
        </h3>
        {onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={`Delete ${card.title}`}
            className="shrink-0 rounded-md p-1 text-[var(--text-secondary)] opacity-70 transition hover:bg-[var(--danger-tint)] hover:text-[var(--danger)] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {card.details && (
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {card.details}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)]/70 pt-2.5">
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--accent-secondary-border)] bg-[var(--accent-secondary-tint)] text-[10px] font-semibold tracking-tight text-[var(--accent-secondary)]"
        >
          {getInitials(card.assignee)}
        </span>
        <span className="truncate text-[11.5px] font-medium text-[var(--text-secondary)]">
          {card.assignee}
        </span>
      </div>
    </article>
  );
}

/** Sortable and draggable card bound to a column. */
export function KanbanCard({
  card,
  columnId,
  onDelete,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", columnId, card },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="touch-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-xl"
    >
      <CardSurface
        card={card}
        isDragging={isDragging}
        onDelete={() => onDelete(columnId, card.id)}
      />
    </div>
  );
}
