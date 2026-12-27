import { sanitizeNote } from "@/lib/migrations";
import { createId } from "@/lib/utils";
import type { BoardItem, NoteItem, NoteTemplate } from "@/types/dormboard";

export const BUILTIN_TEMPLATES: NoteTemplate[] = [
  {
    id: "tpl_daily",
    name: "Daily Focus Checklist",
    emoji: "☀️",
    color: "yellow",
    pinStyle: "pin",
    tags: ["#daily"],
    completionBadge: { emoji: "✅", label: "Day Complete" },
    checklist: [
      { text: "Top priority task", indent: 0 },
      { text: "Sub-step 1", indent: 1 },
      { text: "Review & wrap up", indent: 0 },
    ],
  },
  {
    id: "tpl_project",
    name: "Project Sprint Card",
    emoji: "🚀",
    color: "lavender",
    pinStyle: "clip",
    tags: ["#project"],
    completionBadge: { emoji: "🚀", label: "Shipped" },
    checklist: [
      { text: "Setup & planning", indent: 0 },
      { text: "Core build", indent: 0 },
      { text: "Test & verify", indent: 1 },
      { text: "Deploy", indent: 0 },
    ],
  },
  {
    id: "tpl_shopping",
    name: "Quick Shopping / Split",
    emoji: "🛒",
    color: "sky",
    pinStyle: "tape",
    tags: ["#errands"],
    completionBadge: { emoji: "🛍️", label: "Picked Up" },
    checklist: [
      { text: "Essentials", indent: 0 },
      { text: "Snacks / extras", indent: 0 },
    ],
  },
];

export function buildAiPrompt(board: BoardItem): string {
  const columnNames = board.columns.map((c) => c.title).join(", ");
  return `Convert my notes/tasks below into DormBoard JSON.
Return ONLY valid JSON inside a \`\`\`json code block matching this schema:
{
  "notes": [
    {
      "title": "Short clear title",
      "emoji": "📌",
      "body": "Optional short markdown note (**bold**, links, bullets)",
      "color": "yellow | mint | coral | lavender | sky | peach",
      "pinStyle": "pin | tape | clip",
      "tags": ["#tag1", "#tag2"],
      "dueLabel": "Optional readable label like 'Dec 31'",
      "dueDateISO": "Optional YYYY-MM-DD",
      "completionBadge": { "emoji": "✅", "label": "Done" },
      "checklist": [
        { "text": "Main step", "done": false, "indent": 0 },
        { "text": "Nested sub-step", "done": false, "indent": 1 }
      ]
    }
  ]
}

Target board: "${board.name}" (available columns: ${columnNames}).
Rules:
- Keep titles concise.
- Use "indent": 1 for sub-checklist items (never on the very first checklist item).
- Pick fitting pastel colors from: yellow, mint, coral, lavender, sky, peach.

My rough notes / tasks:
[PASTE YOUR ROUGH NOTES OR PROMPT HERE]`;
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim().replace(/^\uFEFF/, "");
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

export function parseAiNotesJson(
  rawText: string,
  targetBoard: BoardItem,
  targetColumnId: string
): NoteItem[] {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new Error("Paste JSON from your AI chat first.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      "Could not parse JSON. Make sure you copied the complete JSON object or array from your AI."
    );
  }

  let rawNotes: unknown[] = [];
  if (Array.isArray(parsed)) {
    rawNotes = parsed;
  } else if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    if (Array.isArray(record.notes)) {
      rawNotes = record.notes;
    } else if (typeof record.title === "string") {
      rawNotes = [record];
    } else {
      throw new Error(
        'Expected JSON with a "notes" array, an array of notes, or a single note object.'
      );
    }
  } else {
    throw new Error("Invalid AI JSON payload.");
  }

  const now = new Date().toISOString();
  const sanitized = rawNotes
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      // Force fresh IDs and target board/column so AI JSON always pins cleanly
      return sanitizeNote(
        {
          ...obj,
          id: createId("note"),
          boardId: targetBoard.id,
          columnId:
            typeof obj.columnId === "string" &&
            targetBoard.columns.some((c) => c.id === obj.columnId)
              ? obj.columnId
              : targetColumnId,
          status: "active",
          createdAt: now,
          updatedAt: now,
        },
        [targetBoard],
        idx
      );
    })
    .filter((n): n is NoteItem => n !== null);

  if (sanitized.length === 0) {
    throw new Error("No valid notes were found inside the JSON.");
  }

  return sanitized;
}
