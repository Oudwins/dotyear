/**
 * Design tokens shared by both apps (from docs/design/mockup.html). The web
 * app turns these into CSS variables, the mobile app uses them directly.
 */
export const palette = {
  board: "#E4EAE9",
  app: "#F5F7F7",
  surface: "#FFFFFF",
  ink: "#18232C",
  muted: "#667480",
  faint: "#9AA6AE",
  line: "#DCE3E4",
  accent: "#0E6A70",
  accentSoft: "#DCEEEE",
  accentWash: "#F6FBFB",
  warn: "#D42E3C",
  warnSoft: "#FCE6E7",
  warnWash: "#FFF8F8",
  goalSoft: "#FFF1D6",
  goalInk: "#8A5A00",
  empty: "#E7EDEE",
  slip: "#56636D",
  track: "#EDF1F2",
  segment: "#E6EBEC",
  side: "#EDF1F1",
  chevron: "#C2CACE",
  outDay: "#C2CACE",
  checkbox: "#C4CDD0",
  dim: "rgba(17,32,38,0.42)",
} as const;

export const fonts = {
  display: "Bricolage Grotesque",
  body: "Onest",
} as const;

/** Colors a habit or country can take. */
export const SWATCHES = [
  "#E0443E",
  "#E86A2C",
  "#E39A0B",
  "#D4A000",
  "#1E9466",
  "#2D8A57",
  "#0E8FA0",
  "#2F6FEB",
  "#3557C9",
  "#7B4BC2",
  "#C9466A",
] as const;

/** The first swatch not taken yet, or the least used one. */
export function nextSwatch(taken: string[]) {
  const counts = SWATCHES.map(
    (s) => taken.filter((t) => t.toLowerCase() === s.toLowerCase()).length,
  );
  const min = Math.min(...counts);
  return SWATCHES[counts.indexOf(min)] ?? SWATCHES[0];
}

function toRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

function toHex(rgb: readonly number[]) {
  return `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
}

const mixed = new Map<string, string>();

function mix(hex: string, with_: string, amount: number) {
  const key = `${hex}${with_}${amount}`;
  let out = mixed.get(key);
  if (out === undefined) {
    const a = toRgb(hex);
    const b = toRgb(with_);
    out = toHex(a.map((v, i) => v + ((b[i] ?? 0) - v) * amount));
    mixed.set(key, out);
  }
  return out;
}

/** Light background version of a color (stay bands, country days). */
export const tint = (hex: string) => mix(hex, "#FFFFFF", 0.8);

/** Darker version of a color for big numbers on white. */
export const deepen = (hex: string) => mix(hex, "#000000", 0.18);
