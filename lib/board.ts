export type ThemeMode = "day" | "night";

export interface Card {
  id: string;
  title: string;
  details: string;
  assignee: string;
}

export interface Column {
  id: string;
  title: string;
  cards: Card[];
}

export interface BoardState {
  columns: Column[];
}

export interface NewCardInput {
  title: string;
  details: string;
  assignee: string;
}

const INITIAL_COLUMNS: Column[] = [
  {
    id: "col-backlog",
    title: "Backlog",
    cards: [
      {
        id: "card-1",
        title: "Audit mobile navigation touch targets",
        details:
          "Verify interactive controls meet 44px minimum hit area across viewport breakpoints.",
        assignee: "Nadia Rahman",
      },
      {
        id: "card-2",
        title: "Draft Q4 API deprecation schedule",
        details:
          "Outline migration timeline and sunset headers for legacy v1 endpoints.",
        assignee: "Tariq Mahmood",
      },
    ],
  },
  {
    id: "col-ready",
    title: "Ready",
    cards: [
      {
        id: "card-3",
        title: "Refine webhook retry backoff curve",
        details:
          "Switch from linear intervals to jittered exponential backoff up to six attempts.",
        assignee: "Elena Vance",
      },
      {
        id: "card-4",
        title: "Standardize empty state typography",
        details:
          "Align heading scale and muted ink contrast across table and board views.",
        assignee: "Sana Mirza",
      },
    ],
  },
  {
    id: "col-progress",
    title: "In Progress",
    cards: [
      {
        id: "card-5",
        title: "Implement keyboard focus restoration",
        details:
          "Return focus to the triggering column button when dismissing the card dialog.",
        assignee: "Bilal Ahmed",
      },
      {
        id: "card-6",
        title: "Optimize bundle chunk splitting",
        details:
          "Separate drag-and-drop utilities from initial server shell payload.",
        assignee: "Elena Vance",
      },
    ],
  },
  {
    id: "col-review",
    title: "In Review",
    cards: [
      {
        id: "card-7",
        title: "Verify contrast ratios for night theme",
        details:
          "Confirm WCAG AA compliance on slate surfaces, indigo actions, and amber accents.",
        assignee: "Sana Mirza",
      },
    ],
  },
  {
    id: "col-done",
    title: "Done",
    cards: [
      {
        id: "card-8",
        title: "Configure automated CI test matrix",
        details:
          "Run unit and browser integration suites on every pull request.",
        assignee: "Tariq Mahmood",
      },
      {
        id: "card-9",
        title: "Establish design token architecture",
        details:
          "Define semantic surface, border, and contrast variables for Day and Night modes.",
        assignee: "Nadia Rahman",
      },
    ],
  },
];

/** Create a fresh copy of the initial five-column board with dummy cards. */
export function createInitialBoard(): BoardState {
  return {
    columns: INITIAL_COLUMNS.map((col) => ({
      ...col,
      cards: col.cards.map((card) => ({ ...card })),
    })),
  };
}

/** Rename one of the fixed columns if the trimmed title is non-empty. */
export function renameColumn(
  state: BoardState,
  columnId: string,
  title: string
): BoardState {
  const trimmed = title.trim();
  if (!trimmed) return state;

  return {
    columns: state.columns.map((col) =>
      col.id === columnId ? { ...col, title: trimmed } : col
    ),
  };
}

/** Append a new card to the target column. */
export function addCard(
  state: BoardState,
  columnId: string,
  input: NewCardInput,
  id?: string
): BoardState {
  const title = input.title.trim();
  if (!title) return state;

  const newCard: Card = {
    id: id ?? `card-${crypto.randomUUID().slice(0, 8)}`,
    title,
    details: input.details.trim(),
    assignee: input.assignee.trim() || "Unassigned",
  };

  return {
    columns: state.columns.map((col) =>
      col.id === columnId ? { ...col, cards: [...col.cards, newCard] } : col
    ),
  };
}

/** Remove a card from its column by ID. */
export function deleteCard(
  state: BoardState,
  columnId: string,
  cardId: string
): BoardState {
  return {
    columns: state.columns.map((col) =>
      col.id === columnId
        ? { ...col, cards: col.cards.filter((c) => c.id !== cardId) }
        : col
    ),
  };
}

function findCardLocation(
  columns: Column[],
  cardId: string
): { colIndex: number; cardIndex: number } | null {
  for (let colIndex = 0; colIndex < columns.length; colIndex++) {
    const cardIndex = columns[colIndex].cards.findIndex((c) => c.id === cardId);
    if (cardIndex !== -1) return { colIndex, cardIndex };
  }
  return null;
}

/** Move a card over another card or directly onto a column container. */
export function moveCard(
  state: BoardState,
  activeCardId: string,
  overId: string
): BoardState {
  if (activeCardId === overId) return state;

  const source = findCardLocation(state.columns, activeCardId);
  if (!source) return state;

  const overColIndex = state.columns.findIndex((c) => c.id === overId);
  const targetCard = overColIndex === -1 ? findCardLocation(state.columns, overId) : null;

  if (overColIndex === -1 && !targetCard) return state;

  const destColIndex = overColIndex !== -1 ? overColIndex : targetCard!.colIndex;
  const columns = state.columns.map((col) => ({
    ...col,
    cards: [...col.cards],
  }));

  const [moved] = columns[source.colIndex].cards.splice(source.cardIndex, 1);

  if (overColIndex !== -1) {
    columns[destColIndex].cards.push(moved);
  } else {
    columns[destColIndex].cards.splice(targetCard!.cardIndex, 0, moved);
  }

  return { columns };
}

/** Extract up to two uppercase initials from a person's name. */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
