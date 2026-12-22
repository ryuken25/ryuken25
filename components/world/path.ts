// The route through the worlds. Shared by the page (no three.js here) and
// the engine, so scroll, panels, the timeline and the camera agree.

export type StopId = "island" | "now" | "code" | "edits" | "experience" | "contact";

export interface Stop {
  id: StopId;
  world: number; // 0 home, 1 works, 2 story, 3 contact
  vh: number; // section height in viewport heights
  dwell: number; // share of the section where the camera holds; the last screen of scroll is flight
  phase: number; // time of day, 0..1
  night: number; // the same stop in the dark theme
  frame: [number, number]; // desktop [x, y] pan so the subject clears the text
  mframe: [number, number]; // same on phones
}

// The text sits in a sticky, screen-high panel, so it scrolls away during the
// last screen of its section. That is exactly when the camera flies.
const stop = (id: StopId, world: number, vh: number, fly: boolean, phase: number, night: number, frame: Stop["frame"], mframe: Stop["mframe"]): Stop => ({
  id, world, vh, dwell: fly ? (vh - 1) / vh : 1, phase, night, frame, mframe,
});

export const STOPS: Stop[] = [
  stop("island", 0, 1.35, true, 0.1, 0.8, [0.3, -0.64], [0, 0.06]),
  // "now" does not fly: the work section slides over it, and the camera cuts
  // to the gallery while it is covered.
  stop("now", 0, 1.8, false, 0.22, 0.78, [0.4, -0.02], [0, 0.34]),
  stop("code", 1, 2, true, 0.42, 0.74, [0.38, -0.02], [0, 0.4]),
  stop("edits", 1, 2, true, 0.72, 0.72, [0.34, 0.3], [0, 0.5]),
  stop("experience", 2, 5, true, 0.8, 0.8, [0.34, 0.28], [0, 0.48]),
  // after contact the camera flies on, back to the island
  stop("contact", 3, 2, true, 1.0, 0.82, [0.38, -0.12], [0, 0.6]),
];
export const CUT_AFTER = STOPS.findIndex((s) => s.id === "now");

export const YEARS = [2020, 2023, 2024, 2025, 2026, 2027] as const;
export const YEAR_MIN = 2020;
export const YEAR_MAX = 2027.6;

const EXP = STOPS.findIndex((s) => s.id === "experience");

// Scroll position inside the experience section -> year on the timeline.
export function storyYear(frac: number) {
  const k = Math.min(1, Math.max(0, frac / (STOPS[EXP].dwell * 0.97)));
  return YEAR_MIN + k * (YEAR_MAX - YEAR_MIN);
}
export function storyFrac(year: number) {
  const k = (year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN);
  return Math.min(1, Math.max(0, k)) * STOPS[EXP].dwell * 0.97;
}


// Continuous island index for a year. The camera holds on each island and
// flies to the next one just before its year starts, so the island you see
// always matches the year card. Shared by the 3D camera and the HTML panel.
export function yearIndex(year: number) {
  const y = Math.min(YEARS[YEARS.length - 1], Math.max(YEARS[0], year));
  let i = 0;
  while (i < YEARS.length - 2 && y >= YEARS[i + 1]) i++;
  const gap = YEARS[i + 1] - YEARS[i];
  const arrive = YEARS[i + 1] - 0.08;
  const fly = Math.min(1.1, gap * 0.55);
  const k = Math.min(1, Math.max(0, (y - (arrive - fly)) / fly));
  return i + k * k * (3 - 2 * k);
}

// Year shown in the panel: the island the camera is closest to.
export function activeYearOf(year: number) {
  return YEARS[Math.min(YEARS.length - 1, Math.round(yearIndex(year)))];
}
