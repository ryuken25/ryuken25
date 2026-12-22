import type { LogiAudio } from "../contract";
import { SPRITE } from "./sprite";

// One mp3 with every sound in it, one AudioContext, both created on the first setEnabled(true).

const URL = "/logi/sfx/logi.mp3";
const MASTER = 0.6;
const DUCKED = 0.03;
const LIMIT = 4;
const BUCKET = 6; // sounds that may start at once, and per second after that

const isVox = (n: string) => n.startsWith("vox");
const isStep = (n: string) => n.startsWith("step");

interface Voice {
  node: AudioBufferSourceNode;
  gain: GainNode;
  level: number;
}

export function createAudio(): LogiAudio {
  let enabled = false;
  let dead = false;
  let ducked = false;
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let buffer: AudioBuffer | null = null;
  let loading = false;
  let shift = 0;
  let playing: Voice[] = []; // oldest first
  let tokens = BUCKET;
  let refill = 0;
  const free: Record<string, number> = {}; // when a sound (or the whole voice) may start again
  const warned = new Set<string>();

  const ramp = (p: AudioParam, v: number, tau: number) => {
    const t = ctx!.currentTime;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(v, t, tau);
  };
  const target = () => (enabled ? (ducked ? DUCKED : MASTER) : 0);
  const level = () => {
    if (ctx) ramp(master.gain, target(), enabled && !ducked ? 0.25 : 0.06);
  };
  const stop = (v: Voice) => {
    playing = playing.filter((p) => p !== v);
    ramp(v.gain.gain, 0, 0.012);
    v.node.stop(ctx!.currentTime + 0.08);
  };
  const wake = () => {
    if (ctx) (document.hidden || !enabled ? ctx.suspend() : ctx.resume()).catch(() => {});
  };

  const load = async (c: AudioContext) => {
    if (buffer || loading) return;
    loading = true;
    try {
      const res = await fetch(URL);
      if (!res.ok) throw 0;
      const data = await res.arrayBuffer();
      if (dead) return;
      const b = await c.decodeAudioData(data);
      if (dead) return;
      // The file opens with a click. Finding it cancels the start delay that mp3 decoders disagree about.
      const d = b.getChannelData(0);
      let i = 0;
      while (i < d.length && Math.abs(d[i]) < 0.2) i++;
      shift = i / b.sampleRate;
      buffer = b;
    } catch {
      // stays silent; the next setEnabled(true) tries again
    } finally {
      loading = false;
    }
  };

  return {
    names: Object.keys(SPRITE),
    get enabled() {
      return enabled;
    },

    setEnabled(on) {
      if (dead || (on === enabled && (!on || buffer))) return;
      enabled = on;
      if (on) {
        if (!ctx) {
          try {
            ctx = new AudioContext();
          } catch {
            enabled = false;
            return;
          }
          master = ctx.createGain();
          master.gain.value = 0;
          master.connect(ctx.destination);
          document.addEventListener("visibilitychange", wake);
        }
        wake();
        void load(ctx);
      } else {
        [...playing].forEach(stop);
        setTimeout(() => !enabled && !dead && wake(), 300); // after the fade
      }
      level();
    },

    play(name, { volume = 1, rate = 1 } = {}) {
      const takes = Object.prototype.hasOwnProperty.call(SPRITE, name) ? SPRITE[name] : null;
      if (!takes) {
        if (process.env.NODE_ENV !== "production" && !warned.has(name)) {
          warned.add(name);
          console.warn(`[logi] unknown sound "${name}"`);
        }
        return;
      }
      if (!enabled || !ctx || !buffer || document.hidden) return;
      if (ctx.state !== "running") return wake();

      const step = isStep(name);
      const vox = isVox(name);
      const now = ctx.currentTime;
      const key = step ? "step" : vox ? "vox" : name;
      if (now < (free[name] || 0) || now < (free[key] || 0)) return;

      // Budget for wild scrolling. Steps go silent first, so a landing or a word can still get through.
      tokens = Math.min(BUCKET, tokens + (now - refill) * BUCKET);
      refill = now;
      if (tokens < (step ? 3 : 1)) return;

      const j = Math.random() * 2 - 1;
      const loud = Math.max(0, Math.min(1.5, volume)) * (step ? 0.85 + 0.15 * Math.random() : 1);
      if (!loud) return;
      if (playing.length >= LIMIT) {
        const quiet = playing.reduce((a, b) => (b.level < a.level ? b : a));
        if (quiet.level > loud) return;
        stop(quiet);
      }
      tokens -= step ? 0.6 : 1;

      const at = 2 * Math.floor((Math.random() * takes.length) / 2);
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      const speed = Math.max(0.5, Math.min(2, rate)) * (1 + j * (step ? 0.09 : 0.02));
      const length = takes[at + 1];
      const voice = { node, gain, level: loud };
      node.buffer = buffer;
      node.playbackRate.value = speed;
      gain.gain.value = loud;
      node.connect(gain).connect(master);
      node.onended = () => {
        playing = playing.filter((p) => p !== voice);
        gain.disconnect();
      };
      if (!playing.length) {
        // Browsers pause the ramp of a silent graph, so a duck made in silence would leak into this sound.
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(target(), now);
      }
      node.start(now, shift + takes[at], length);
      playing.push(voice);

      // No sound overlaps itself. Steps may repeat fast. One word at a time, the same word not twice in a row.
      free[key] = now + (step ? 0.075 : length / speed + (vox ? 0.35 : 0.05));
      if (vox) free[name] = now + 2.5;
    },

    duck(on) {
      if (on === ducked) return;
      ducked = on;
      level();
    },

    dispose() {
      if (dead) return;
      dead = true;
      enabled = false;
      document.removeEventListener("visibilitychange", wake);
      level();
      const c = ctx;
      buffer = ctx = null;
      playing = [];
      if (c) setTimeout(() => void c.close().catch(() => {}), 200);
    },
  };
}
