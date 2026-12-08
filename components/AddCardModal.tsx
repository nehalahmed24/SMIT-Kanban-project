"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { NewCardInput } from "@/lib/board";

interface AddCardModalProps {
  columnTitle: string;
  suggestions: string[];
  onClose: () => void;
  onSubmit: (input: NewCardInput) => void;
}

/** Modal dialog for creating a new card with title, details, and assignee. */
export function AddCardModal({
  columnTitle,
  suggestions,
  onClose,
  onSubmit,
}: AddCardModalProps) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [assignee, setAssignee] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title,
      details,
      assignee,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-card-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary)]">
              {columnTitle}
            </p>
            <h2
              id="add-card-heading"
              className="mt-1 text-base font-semibold text-[var(--text-primary)]"
            >
              New card
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="card-title"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="card-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Finalize webhook signature verification"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="card-details"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Details
            </label>
            <textarea
              id="card-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Outline scope or key implementation notes"
              className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="card-assignee"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Responsible person
            </label>
            <input
              id="card-assignee"
              type="text"
              required
              list="meridian-assignees"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="Nadia Rahman"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <datalist id="meridian-assignees">
              {suggestions.map((person) => (
                <option key={person} value={person} />
              ))}
            </datalist>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] transition hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              Create card
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
