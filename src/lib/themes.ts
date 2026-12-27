import type { BoardTheme } from "@/types/dormboard";

export interface ThemeMeta {
  id: BoardTheme;
  label: string;
  canvasClass: string;
  swatch: string;
  isDark: boolean;
}

export const BOARD_THEMES: ThemeMeta[] = [
  {
    id: "cork",
    label: "Warm Cork",
    canvasClass: "corkboard-surface",
    swatch: "#B88753",
    isDark: false,
  },
  {
    id: "dark",
    label: "Dark Desk",
    canvasClass: "dark-desk-surface",
    swatch: "#1E293B",
    isDark: true,
  },
  {
    id: "cream",
    label: "Minimal Cream",
    canvasClass: "cream-linen-surface",
    swatch: "#EDE6D9",
    isDark: false,
  },
  {
    id: "sage",
    label: "Sage Felt",
    canvasClass: "sage-felt-surface",
    swatch: "#6B8E78",
    isDark: false,
  },
];

export function getThemeMeta(theme?: BoardTheme): ThemeMeta {
  return BOARD_THEMES.find((t) => t.id === theme) ?? BOARD_THEMES[0];
}
