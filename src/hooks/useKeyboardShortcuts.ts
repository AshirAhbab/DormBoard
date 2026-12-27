"use client";

import { useEffect } from "react";
import { isEditableTarget } from "@/lib/utils";

interface KeyboardShortcutHandlers {
  onCommandPalette: () => void;
  onNewNote: () => void;
  onFocusSearch: () => void;
  onEscape: () => void;
  onUndo: () => void;
}

export function useKeyboardShortcuts({
  onCommandPalette,
  onNewNote,
  onFocusSearch,
  onEscape,
  onUndo,
}: KeyboardShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape();
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onCommandPalette();
        return;
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "z" &&
        !event.shiftKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        onUndo();
        return;
      }

      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableTarget(event.target)
      ) {
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        onNewNote();
      } else if (event.key === "/") {
        event.preventDefault();
        onFocusSearch();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCommandPalette, onEscape, onFocusSearch, onNewNote, onUndo]);
}
