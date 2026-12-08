"use client";

import { Moon, Sun } from "lucide-react";
import type { ThemeMode } from "@/lib/board";

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

/** Toggle between Day and Night contrast themes. */
export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isNight = theme === "night";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isNight ? "Switch to day mode" : "Switch to night mode"}
      data-testid="theme-toggle"
      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-xs transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
    >
      {isNight ? (
        <>
          <Sun className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
          <span>Day</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Night</span>
        </>
      )}
    </button>
  );
}
