// A tiny event bus shared by the page, the 3D island and the two characters.
// Nothing here may import React or three: every side loads it for free.

export type Who = "logi" | "tirta";

export interface Say {
  who: Who;
  text: string;
  ms?: number; // reading time; default from text length
  /** viewport px of the speaker's head, and its radius when that varies, read every frame the bubble is up; null hides it */
  anchor: () => { x: number; y: number; r?: number } | null;
}

export interface CastEvents {
  say: Say;
  hush: Who | "all";
  /** the visitor's pointer is on / off Tirta, or picked her (n = clicks in a row) */
  "tirta:hover": boolean;
  "tirta:click": number;
  /** Logi asks Tirta to wave back; Tirta answers with "tirta:waved" when her wave ends */
  "tirta:wave": void;
  "tirta:waved": void;
  /** true while Tirta is on screen and the island is drawn in 3D */
  "tirta:visible": boolean;
  /** page events the characters react to */
  theme: boolean; // true = night
  nav: string; // a dock / link jump to a section id, e.g. "edits"
  lap: void; // the page loops from contact to the top
  "sheet:open": string; // id of the opened card
  "sheet:close": void;
  "clip:scrub": { x: number; y: number; fast: boolean }; // viewport px of the playhead while it is dragged
  "clip:release": void;
  "video:playing": boolean; // a portfolio video with sound is playing
}

type Fn<K extends keyof CastEvents> = (p: CastEvents[K]) => void;
const subs: { [K in keyof CastEvents]?: Set<Fn<K>> } = {};

export const cast = {
  on<K extends keyof CastEvents>(type: K, fn: Fn<K>): () => void {
    const set = ((subs[type] as Set<Fn<K>> | undefined) ??= new Set<Fn<K>>() as never);
    (subs as Record<string, unknown>)[type] = set;
    set.add(fn);
    return () => set.delete(fn);
  },
  emit<K extends keyof CastEvents>(type: K, ...p: CastEvents[K] extends void ? [] : [CastEvents[K]]) {
    (subs[type] as Set<Fn<K>> | undefined)?.forEach((fn) => fn(p[0] as CastEvents[K]));
  },
};
