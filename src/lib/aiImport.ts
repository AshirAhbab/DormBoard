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

export const AI_DEMO_NOTE = {
  id: "note-cs301",
  boardId: "board-main-dorm",
  columnId: "todo",
  order: 0,
  title: "CS 301 Lab Assignment",
  emoji: "📚",
  body: "Submit before **lab check-in** and double-check README screenshots.",
  color: "yellow",
  pinStyle: "pin",
  starred: true,
  archived: false,
  dueDate: "2026-12-29T18:00:00+06:00",
  dueLabel: "Due: Tue, 6 PM",
  tags: ["#academics", "#room304"],
  assignee: "Nadia",
  completionBadge: { emoji: "✅", label: "Submitted" },
  checklist: [
    { id: "chk-1", text: "Setup repo", done: true, indent: 0 },
    { id: "chk-2", text: "Code submission", done: false, indent: 0 },
    { id: "chk-3", text: "Push final commit", done: false, indent: 1 },
    { id: "chk-4", text: "Write report", done: false, indent: 0 },
  ],
  updatedAt: "2026-12-27T14:00:00+06:00",
};

export const AI_DEMO_JSON = JSON.stringify({ notes: [AI_DEMO_NOTE] }, null, 2);

export function buildAiPrompt(board: BoardItem): string {
  const columnNames = board.columns.map((c) => c.title).join(", ");
  return `Convert my rough notes or tasks below into DormBoard JSON.
Return ONLY valid JSON inside a \`\`\`json code block (you can include 1 or multiple notes inside the "notes" array).

Example JSON format:
\`\`\`json
${AI_DEMO_JSON}
\`\`\`

Field guide:
- "title": short note heading
- "emoji": optional single emoji (e.g. "📚", "💻", "🚀", "🛒")
- "body": optional markdown note (**bold**, *italic*, \`code\`, links, "- bullets")
- "color": one of yellow, mint, coral, lavender, sky, peach, rose, lemon, teal, periwinkle, sand, cream
- "pinStyle": "pin", "tape", or "clip"
- "starred": true/false (pins note to top)
- "dueDate" / "dueDateISO": optional ISO date ("YYYY-MM-DD" or full ISO timestamp)
- "dueLabel": optional short due badge text (e.g. "Due: Tue, 6 PM")
- "assignee": optional person/roommate name
- "tags": array of hashtags (e.g. ["#academics", "#room304"])
- "completionBadge": optional { "emoji": "✅", "label": "Done" } shown at 100%
- "checklist": array of { "text": "...", "done": false, "indent": 0 | 1 } (use "indent": 1 for sub-checklist items below a main item)

Target board: "${board.name}" (columns: ${columnNames}).

My rough notes / tasks:
[PASTE YOUR ROUGH NOTES OR IDEA HERE]`;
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
