// The registry. Clip files add themselves with register(); the lab and the actor see whatever is in here.
import type { PlayOpts } from "../contract";
import { moveClips } from "./clips-move";
import type { Clips } from "./types";

export const clips: Clips = { ...moveClips };

/** A scene for the lab: clips one after the other. `hold` = seconds before moving on (default: until the clip is
 *  done; loops need it). vx, vy are what the controller would report meanwhile, in body heights a second */
export interface Chain {
  title: string;
  steps: { clip: string; hold?: number; vx?: number; vy?: number; opts?: PlayOpts }[];
}
export const chains: Record<string, Chain> = {};

const subs = new Set<() => void>();
const changed = () => subs.forEach((f) => f());
/** adds clips (or replaces them, which makes hot reload work) and returns the whole registry */
export function register(more: Clips): Clips {
  Object.assign(clips, more);
  changed();
  return clips;
}
export function registerChains(more: Record<string, Chain>) {
  Object.assign(chains, more);
  changed();
}
export function onRegister(f: () => void): () => void {
  subs.add(f);
  return () => subs.delete(f);
}
export { HANG, pullUpRise, runHalf } from "./clips-move";
export * from "./pose";
export * from "./types";
