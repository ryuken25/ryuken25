// The route through the worlds. Shared by the page (no three.js here) and
// the engine, so scroll, panels, the timeline and the camera agree.

export type StopId = "island" | "now" | "code" | "edits" | "experience" | "contact";

export interface Stop {
  id: StopId;
  world: number; // 0 home, 1 works, 2 story, 3 contact
  dwell: number; // share of the section where the camera holds still; the rest is flight
  phase: number; // time of day, 0..1
  vh: number; // section height in viewport heights
  frame: [number, number]; // desktop [x, y] pan so the subject clears the panels
  mframe: [number, number]; // same on phones
}

export const STOPS: Stop[] = [
  { id: "island", world: 0, dwell: 0.7, phase: 0.08, vh: 3, frame: [0.12, 0.02], mframe: [0, 0.1] },
  { id: "now", world: 0, dwell: 0.7, phase: 0.27, vh: 2.8, frame: [0.28, 0.04], mframe: [0, 0.42] },
  { id: "code", world: 1, dwell: 0.7, phase: 0.42, vh: 2.6, frame: [0.27, 0.04], mframe: [0, 0.42] },
  { id: "edits", world: 1, dwell: 0.6, phase: 0.55, vh: 2.2, frame: [0.3, 0.3], mframe: [0, 0.5] },
  { id: "experience", world: 2, dwell: 0.86, phase: 0.8, vh: 6, frame: [0.28, 0.3], mframe: [0, 0.48] },
  { id: "contact", world: 3, dwell: 0.7, phase: 0.95, vh: 2.6, frame: [0.3, 0.04], mframe: [0, 0.42] },
];
export const LOOP_PHASE = 1.08;

export const WORLDS = [
  { id: "island", name: "Island", stop: 0 },
  { id: "works", name: "Works", stop: 2 },
  { id: "experience", name: "Experience", stop: 4 },
  { id: "contact", name: "Contact", stop: 5 },
] as const;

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

export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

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
