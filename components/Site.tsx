"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { contact, edits, intro, introLink, role, now, projects, site } from "@/data/content";
import { cardFor, labelFor, tiktoks, worldSpots, yearCards } from "@/data/world";
import { curveEase, loadCurve } from "@/lib/curve";
import { SOFTWARE_GL } from "@/lib/gl";
import { cast } from "@/lib/cast";
import { CUT_AFTER, STOPS, YEARS, YEAR_MAX, YEAR_MIN, activeYearOf, storyFrac, storyYear, type StopId } from "./world/path";
import type { JourneyApi } from "./world/engine";
import Bands, { bands } from "./Bands";
import CopyEmail from "./CopyEmail";
import CurveEditor from "./CurveEditor";
import Dock, { type DockHandle } from "./Dock";
import LocalTime from "./LocalTime";
import Logo from "./Logo";
import Sheet from "./Sheet";
import ThemeToggle, { THEME_EVENT } from "./ThemeToggle";
import { prefs } from "./logi/ctl/prefs";
import Timeline, { type TLayer } from "./Timeline";
import { ArrowIcon } from "./BrandIcons";

const EXP = STOPS.findIndex((s) => s.id === "experience");
const EDITS = STOPS.findIndex((s) => s.id === "edits");
const LOOP_SECONDS = 20;

// The five keyframes on the dock. "now" belongs to the island, the gallery to work.
const KEYS = [
  { id: "island", label: "Island" },
  { id: "work", label: "Work" },
  { id: "edits", label: "Edits" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
] as const;

const yp = (y: number) => (y - YEAR_MIN) / (YEAR_MAX - YEAR_MIN);
const storyLayers: TLayer[] = [
  { id: "osn", label: "OSN-K Informatics", color: "#f2c14e", start: yp(2020), end: yp(2021), keys: [0.5] },
  { id: "freelance", label: "Freelance developer", color: "#a8c077", start: yp(2023), end: yp(YEAR_MAX), keys: [0.04, 0.3, 0.56, 0.8] },
  { id: "certs", label: "Certificates", color: "#ee9f8c", start: yp(2023.2), end: yp(2026.9), keys: [0.08, 0.36, 0.86] },
  { id: "mellogang", label: "Mellogang Visuals", color: "#c4a3e0", start: yp(2025), end: yp(2026), keys: [0.2, 0.7] },
  { id: "degree", label: "S.Kom, ITB STIKOM Bali", color: "#a9c3f5", start: yp(2026), end: yp(2026.95), keys: [0.6] },
];
const storyTicks = [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027].map((y) => ({ at: yp(y), label: y === 2027 ? "Now" : `'${String(y).slice(2)}` }));
const editLayers: TLayer[] = edits.map((e) => ({ id: e.id, label: e.handle, color: e.color, start: e.start, end: e.end, keys: e.keys }));
const editTicks = [0, 5, 10, 15].map((s) => ({ at: s / LOOP_SECONDS, label: `${s}s` }));

function timecode(p: number) {
  const total = p * LOOP_SECONDS;
  const s = Math.floor(total);
  const f = Math.floor((total - s) * 25);
  return `0:00:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

const links = [
  { label: "GitHub", href: site.github },
  { label: "LinkedIn", href: site.linkedin },
  { label: "Instagram", href: site.instagram },
  ...tiktoks.map((t) => ({ label: `TikTok, ${t.name}`, href: t.href })),
  ...(site.fiverrHandle ? [{ label: "Fiverr", href: `https://www.fiverr.com/${site.fiverrHandle}` }] : []),
  { label: "Resume, PDF", href: site.resume },
];

const shelf = projects.filter((p) => !p.band);

// "soft" is a browser that draws WebGL on the CPU. It can show the scene, but
// starting it costs seconds, so there it waits behind a still picture.
function webgl(): "none" | "soft" | "gpu" {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "none";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return SOFTWARE_GL.test(name) ? "soft" : "gpu";
  } catch {
    return "none";
  }
}

function Letters({ text, from }: { text: string; from: number }) {
  return (
    <span className="name-line" aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={i} style={{ ["--i" as string]: from + i }}>
          {ch}
        </span>
      ))}
    </span>
  );
}

export default function Site() {
  const [key, setKey] = useState(0); // active dock keyframe
  const [stop, setStop] = useState(0);
  const [yearAt, setYearAt] = useState<number>(YEAR_MIN); // 2020.0 to 2027.6, moves with scroll
  const [sel, setSel] = useState<string | null>(null);
  const [motion, setMotion] = useState(false);
  const [take, setTake] = useState(0); // remounts the name so its entrance plays again
  const [editP, setEditP] = useState(0.02);
  const [playing, setPlaying] = useState(true);
  const [editActive, setEditActive] = useState<string | null>(edits[0].id);
  const [loop, setLoop] = useState(false); // past contact the island comes around again
  const [marks, setMarks] = useState<number[]>([]);
  const [Guide, setGuide] = useState<React.ComponentType<{ motion: boolean }> | null>(null); // Logi, loaded last

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLElement>(null);
  const again = useRef<HTMLDivElement>(null);
  const secs = useRef<(HTMLElement | null)[]>([]);
  const dock = useRef<DockHandle>(null);
  const api = useRef<JourneyApi | null>(null);
  const geo = useRef({ tops: [] as number[], hs: [] as number[], work: [0, 0], keys: [] as number[], max: 1, loop: 0 });
  const jump = useRef(0);
  const selY = useRef(0);
  const reduced = useRef(false);

  const labels = useMemo(() => {
    const ids = [
      ...worldSpots.map((s) => s.id),
      ...projects.map((p) => `p:${p.slug}`),
      ...edits.map((e) => `e:${e.id}`),
      ...YEARS.map((y) => `y:${y}`),
      ...["about", "ben", "c:github", "c:instagram", "c:tiktok", "c:fiverr", "c:resume", "c:email"],
    ];
    return Object.fromEntries(ids.map((id) => [id, labelFor(id)]));
  }, []);

  const year = activeYearOf(yearAt);

  // ---------- layout ----------
  const measure = useCallback(() => {
    const tops = secs.current.map((el) => el?.offsetTop ?? 0);
    const hs = secs.current.map((el) => el?.offsetHeight ?? 1);
    const w = work.current;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const at = (id: StopId) => tops[STOPS.findIndex((s) => s.id === id)];
    const keys = [0, w?.offsetTop ?? 0, at("edits"), at("experience"), Math.min(max, at("contact"))];
    geo.current = { tops, hs, work: [w?.offsetTop ?? 0, (w?.offsetTop ?? 0) + (w?.offsetHeight ?? 0)], keys, max, loop: again.current?.offsetTop ?? 0 };
  }, []);

  /** scroll position -> 0..1 on the dock, straight lines between keyframes */
  const railOf = useCallback((y: number) => {
    const k = geo.current.keys;
    let i = 0;
    while (i < k.length - 2 && y >= k[i + 1]) i++;
    return (i + Math.min(1, Math.max(0, (y - k[i]) / (k[i + 1] - k[i] || 1)))) / (k.length - 1);
  }, []);
  const yOfRail = (p: number) => {
    const k = geo.current.keys;
    const f = p * (k.length - 1);
    const i = Math.min(k.length - 2, Math.floor(f));
    return k[i] + (k[i + 1] - k[i]) * (f - i);
  };

  const onScroll = useCallback(() => {
    const { tops, hs, work: w } = geo.current;
    if (!tops.length) return;
    let y = window.scrollY;
    const vh = window.innerHeight;
    const lap = geo.current.loop;
    if (lap && y >= lap - 1) {
      // the copy of the first screen is in place; swap it for the real one
      cancelAnimationFrame(jump.current);
      y = Math.max(0, y - lap);
      api.current?.lap();
      window.scrollTo({ top: y, behavior: "instant" });
      history.replaceState(null, "", location.pathname + location.search);
      cast.emit("lap");
    }

    // where the camera is on its route
    let pos: number;
    if (y >= w[0] && y < tops[CUT_AFTER + 1]) pos = CUT_AFTER + 1;
    else {
      let i = 0;
      while (i < STOPS.length - 1 && y >= tops[i + 1]) i++;
      const dwell = STOPS[i].dwell;
      let frac = Math.min(0.9999, Math.max(0, (y - tops[i]) / hs[i]));
      if (i === STOPS.length - 1) {
        // the panel can be taller than a screen; the flight takes the last screen either way
        const over = lap ? (y - (tops[i] + hs[i] - vh)) / vh : 0;
        frac = over > 0 ? Math.min(0.9999, dwell + over * (1 - dwell)) : 0;
      }
      // no camera flights with reduced motion: hold, then cut
      if (reduced.current && frac > dwell) {
        i += frac > dwell + (1 - dwell) / 2 ? 1 : 0;
        frac = frac > dwell && i < STOPS.length && y < tops[i] ? 0 : Math.min(frac, dwell);
      }
      if (reduced.current && i === EXP) frac = storyFrac(activeYearOf(storyYear(frac)));
      pos = i + frac;
    }
    const covered = y > w[0] + 40 && y + vh < w[1] - 120;
    api.current?.setPaused(covered || document.hidden);
    api.current?.setPos(pos);

    const i = Math.floor(pos);
    const st = STOPS[i];
    // the haze behind the text lifts early on the last flight: the name comes up through it
    const near = pos - i > st.dwell + (1 - st.dwell) * (i === STOPS.length - 1 ? 0.12 : 0.5) ? i + 1 : i;
    setStop(near % STOPS.length);
    const mid = y + vh * 0.5;
    let k = 0;
    geo.current.keys.forEach((top, n) => mid >= top && (k = n));
    setKey(!lap && y >= geo.current.max - 4 ? KEYS.length - 1 : k);
    dock.current?.set(railOf(y));
    // text leaves with the light: gone before the sky turns under it
    const out = pos - i > st.dwell ? Math.max(0, 1 - ((pos - i - st.dwell) / (1 - st.dwell)) * 3.2) : 1;
    secs.current[Math.min(i, secs.current.length - 1)]?.style.setProperty("--out", out.toFixed(3));
    setYearAt(i < EXP ? YEAR_MIN : i > EXP ? YEAR_MAX : storyYear(pos - i));
    if (Math.abs(y - selY.current) > 120) setSel((s) => (s ? null : s));
  }, [railOf]);

  // ---------- jumps on the site's curve; any input takes over ----------
  const stopJump = useCallback(() => cancelAnimationFrame(jump.current), []);
  const scrollToY = useCallback(
    (to: number, smooth = true) => {
      stopJump();
      const from = window.scrollY;
      if (!smooth || reduced.current || Math.abs(to - from) < 4) return window.scrollTo(0, to);
      const dur = Math.min(1900, 900 + Math.abs(to - from) * 0.09);
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        window.scrollTo(0, from + (to - from) * curveEase(k));
        if (k < 1) jump.current = requestAnimationFrame(step);
      };
      jump.current = requestAnimationFrame(step);
    },
    [stopJump]
  );
  const goTo = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      measure();
      setSel(null);
      // from the last stop the island is one flight ahead, not a whole page back
      const { loop: lap, keys } = geo.current;
      const ahead = id === "island" && lap > 0 && window.scrollY > keys[keys.length - 1] - window.innerHeight / 2;
      cast.emit("nav", id);
      scrollToY(ahead ? lap : id === "island" ? 0 : Math.min(geo.current.max, el.getBoundingClientRect().top + window.scrollY));
      history.replaceState(null, "", id === "island" ? location.pathname + location.search : `#${id}`);
      el.focus({ preventScroll: true });
    },
    [measure, scrollToY]
  );

  // ---------- boot ----------
  useEffect(() => {
    const html = document.documentElement;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    loadCurve();
    if (reduced.current) setPlaying(false);

    // reveals: hide only what is still below the fold, so nothing flashes
    let io: IntersectionObserver | null = null;
    if (!reduced.current) {
      io = new IntersectionObserver(
        (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io?.unobserve(e.target))),
        { rootMargin: "0px 0px -14% 0px" }
      );
      root.current?.querySelectorAll<HTMLElement>("[data-r]").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
        else io?.observe(el);
      });
      html.classList.add("motion");
    }

    // The opening screen lifts once the scene has drawn. Two frames later, so
    // the lift does not share its first frames with the scene's.
    let lift = 0;
    const ready = () => {
      clearTimeout(lift);
      lift = window.setTimeout(
        () => requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add("ready"))),
        Math.max(0, 1150 - performance.now())
      );
    };

    const gl = webgl();
    if (gl === "none") html.classList.add("flat");
    if (gl === "soft") html.classList.add("soft");
    // no scene to wait for, or it takes too long
    if (gl !== "gpu") ready();
    else lift = window.setTimeout(ready, 4000);

    measure();
    const { keys } = geo.current;
    if (keys.length) {
      const bandTops = bands.map((b) => (document.getElementById(`work-${b.slug}`)?.getBoundingClientRect().top ?? 0) + window.scrollY);
      setMarks([...bandTops, geo.current.tops[CUT_AFTER + 1]].map(railOf));
    }
    let raf = 0;
    const sched = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(onScroll);
    };
    const onResize = () => {
      measure();
      sched();
    };
    window.addEventListener("scroll", sched, { passive: true });
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    window.addEventListener("resize", onResize);
    for (const ev of ["wheel", "touchstart", "keydown"] as const) window.addEventListener(ev, stopJump, { passive: true });
    document.addEventListener("visibilitychange", sched);
    const onTheme = () => api.current?.setNight(html.dataset.theme === "dark");
    window.addEventListener(THEME_EVENT, onTheme);
    onScroll();

    // The page is complete without the scene, so three.js waits for a quiet moment.
    let dead = false;
    const boot = () =>
      Promise.all([
        import("./world/engine"),
        // labels are drawn with the page's fonts, but a font that never arrives must not hold the scene
        Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]),
      ]).then(async ([m]) => {
        if (dead || !stage.current || !tip.current) return;
        try {
          const made = await m.createJourney(stage.current, tip.current, {
            reduced: reduced.current,
            labels,
            sky: document.documentElement,
            night: html.dataset.theme === "dark",
            intro: window.scrollY < 200,
            onPick: (id) => pick(id),
          });
          if (dead) return made.dispose();
          api.current = made;
        } catch {
          html.classList.add("flat");
          ready();
          return;
        }
        if (!html.classList.contains("ready")) ready();
        if (!reduced.current) setLoop(true);
        html.classList.add("lit");
        if (location.search.includes("qa")) (window as unknown as { __j: JourneyApi | null }).__j = api.current;
        onScroll();
      }, () => {
        // the scene's code did not arrive: the page stands without it
        html.classList.add("flat");
        ready();
      });
    let idle = 0;
    const INPUT = ["pointerdown", "pointermove", "wheel", "touchstart", "keydown", "scroll"] as const;
    const onInput = () => {
      for (const ev of INPUT) window.removeEventListener(ev, onInput);
      boot();
    };
    const whenLoaded = () => {
      if (gl === "soft" && window.scrollY < 40) {
        for (const ev of INPUT) window.addEventListener(ev, onInput, { passive: true });
        return;
      }
      if (gl === "gpu") return void boot();
      idle = "requestIdleCallback" in window ? window.requestIdleCallback(boot, { timeout: 600 }) : (setTimeout(boot, 60) as unknown as number);
    };
    if (!html.classList.contains("flat")) {
      if (gl === "gpu" || document.readyState === "complete") whenLoaded();
      else window.addEventListener("load", whenLoaded, { once: true });
    }

    return () => {
      dead = true;
      clearTimeout(lift);
      cancelAnimationFrame(raf);
      stopJump();
      window.removeEventListener("load", whenLoaded);
      for (const ev of INPUT) window.removeEventListener(ev, onInput);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      window.removeEventListener("scroll", sched);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      io?.disconnect();
      for (const ev of ["wheel", "touchstart", "keydown"] as const) window.removeEventListener(ev, stopJump);
      document.removeEventListener("visibilitychange", sched);
      window.removeEventListener(THEME_EVENT, onTheme);
      html.classList.remove("motion", "lit", "soft");
      api.current?.dispose();
      api.current = null;
    };
  }, [labels, measure, onScroll, railOf, stopJump]);

  // Logi and the speech bubbles come after everything else: page ready, screen lifted, browser idle
  useEffect(() => {
    let dead = false;
    let idle = 0;
    let timer = 0;
    const html = document.documentElement;
    const load = () => {
      off();
      import("./logi/Logi").then(
        (m) => !dead && setGuide(() => m.default),
        () => {} // no guide, the page does not need one
      );
    };
    const wait = () => {
      if (!html.classList.contains("ready") || document.readyState !== "complete") return void (timer = window.setTimeout(wait, 250));
      // the first sign of life brings him in; someone who only looks gets him a little later
      for (const ev of INPUT) window.addEventListener(ev, soon, { passive: true });
      timer = window.setTimeout(soon, 2600);
    };
    const INPUT = ["pointermove", "wheel", "touchstart", "keydown", "scroll"] as const;
    const rest = () => INPUT.forEach((ev) => window.removeEventListener(ev, soon));
    const soon = () => {
      clearTimeout(timer);
      rest();
      timer = window.setTimeout(() => {
        // hidden still loads (Tirta's bubbles live there too); only a data saver waits to be asked
        if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData && !prefs.get().show) return;
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(load, { timeout: 3000 });
        else load();
      }, 300);
    };
    const off = prefs.on((p) => p.show && html.classList.contains("ready") && load());
    wait();
    return () => {
      dead = true;
      off();
      rest();
      clearTimeout(timer);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle);
    };
  }, []);

  // End means the end of the content, not one lap further
  useEffect(() => {
    if (!loop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "End" || e.defaultPrevented || (e.target as HTMLElement).closest("input, [role=slider]")) return;
      e.preventDefault();
      goTo("contact");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loop, goTo]);

  /** park the edit timeline at the start of one clip */
  function showClip(id: string) {
    const clip = edits.find((e) => e.id === id);
    if (!clip) return;
    setEditP(clip.start + 0.01);
    setPlaying(false);
  }

  // ---------- picking objects ----------
  function pick(id: string | null) {
    selY.current = window.scrollY;
    if (id) setMotion(false);
    if (id?.startsWith("e:")) showClip(id.slice(2)); // panel, timeline and sheet agree
    setSel(id);
  }
  useEffect(() => {
    if (!sel) return;
    cast.emit("sheet:open", sel);
    return () => cast.emit("sheet:close");
  }, [sel]);
  const closeSheet = useCallback(() => setSel(null), []);
  useEffect(() => {
    // the open sheet covers the right side, so the object lands left of it;
    // in the gallery the list is on the left too, so it stays in the middle
    api.current?.focus(sel, sel?.startsWith("p:") ? 0.16 : -0.2);
  }, [sel]);
  const peek = (slug: string | null) => {
    if (!sel) api.current?.focus(slug && `p:${slug}`, 0.2);
  };

  // ---------- the edited curve, shown on whatever is on screen ----------
  const replay = useCallback(() => {
    api.current?.nudge();
    setTake((t) => t + 1);
    const vis = [...(root.current?.querySelectorAll<HTMLElement>("[data-r].in") ?? [])].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    });
    vis.forEach((el) => el.classList.add("still"));
    vis.forEach((el) => el.classList.remove("in"));
    void document.body.offsetWidth;
    vis.forEach((el) => el.classList.remove("still"));
    vis.forEach((el) => el.classList.add("in"));
  }, []);
  const closeMotion = useCallback(() => {
    setMotion(false);
    document.querySelector<HTMLElement>(".motion-btn")?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!motion) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeMotion();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [motion, closeMotion]);

  // ---------- edits timeline plays by itself while it is on screen ----------
  useEffect(() => {
    if (!playing || stop !== EDITS) return;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      setEditP((x) => (x + dt / LOOP_SECONDS) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, stop]);
  // clips can be moved, so the timeline reports where the playhead is inside one
  const onEditActive = useCallback((id: string | null, at: number) => {
    if (id) setEditActive(id); // over a gap, the last clip stays on
    api.current?.setActive("works", id, at);
  }, []);

  const scrubStory = useCallback(
    (p: number) => {
      const { tops, hs } = geo.current;
      scrollToY(tops[EXP] + storyFrac(YEAR_MIN + p * (YEAR_MAX - YEAR_MIN)) * hs[EXP], false);
    },
    [scrollToY]
  );

  const scene = (id: StopId, tone: "sky" | "night", children: React.ReactNode, back?: React.ReactNode) => {
    const i = STOPS.findIndex((s) => s.id === id);
    return (
      <section
        id={id}
        tabIndex={-1}
        className={`scene s-${id} t-${tone}`}
        ref={(el) => void (secs.current[i] = el)}
        style={{ ["--screens" as string]: id === "contact" && !loop ? 1 : STOPS[i].vh }}
        onFocus={(e) => {
          // Tab can land in a panel that is still sliding; settle it first
          if (e.target === e.currentTarget || !e.target.matches(":focus-visible")) return;
          const top = geo.current.tops[i];
          if (window.scrollY < top - 4) scrollToY(Math.min(top, geo.current.max));
        }}
      >
        {back && <div className="pin back">{back}</div>}
        <div className="pin front">{children}</div>
      </section>
    );
  };

  const editLayer = edits.find((e) => e.id === editActive) ?? edits[0];

  const name = (
    <>
      <Letters text="Winayagatar" from={0} />
      <Letters text="Arya" from={5} />
    </>
  );
  const lead = (
    <div className="lead" data-logi-ground="lead" data-logi-side="0.4">
      <p className="lead-role">{role}</p>
      <p>
        {intro}
        <button type="button" className="textbtn" onClick={() => setMotion(true)}>
          {introLink}
        </button>
        .
      </p>
      <p className="lead-links">
        <a
          className="solid"
          href="#work"
          onClick={(e) => {
            e.preventDefault();
            goTo("work");
          }}
        >
          See the work
        </a>
        <a className="go" href={`mailto:${site.email}`}>
          {site.email}
        </a>
      </p>
    </div>
  );
  const header = (id: string) => (
    <header className="top">
      <a href="/" className="brand" aria-label="wyna.dev, home">
        <Logo />
      </a>
      <a href={site.resume}>Resume</a>
      <ThemeToggle id={id} />
    </header>
  );

  return (
    <div className={`site${sel ? " picked" : ""}`} ref={root}>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <div className="sky" aria-hidden="true" />
      <div className="stage" ref={stage} aria-hidden="true">
        <div className="still-scene" />
        <div className={`veil${stop === 0 ? "" : " on"}${STOPS[stop]?.id === "code" ? " wide" : ""}`} />
        <div className="tip" ref={tip} />
      </div>

      {header("top")}

      <main>
        {scene(
          "island",
          "sky",
          lead,
          <h1 className="name" data-logi-target="content" aria-label={site.name} key={take}>
            {name}
          </h1>
        )}

        {scene(
          "now",
          "sky",
          <div className="panel" data-logi-ground="panel" data-logi-side="0.8">
            <h2 data-r="line" data-logi-ground="text" data-logi-side="0.7">
              <span>{now.heading}</span>
            </h2>
            <p>{now.text}</p>
            <p>{now.doing}</p>
          </div>
        )}

        <section id="work" className="work" tabIndex={-1} ref={work} aria-label="Work">
          <Bands />
        </section>

        {scene(
          "code",
          "sky",
          <div className="panel shelf" data-logi-ground="panel" data-logi-side="0.8">
            <h2 data-r="line" data-logi-ground="text" data-logi-side="0.9">
              <span>More things I built</span>
            </h2>
            <ul data-logi-ground="box" data-logi-side="1" onPointerLeave={() => peek(null)}>
              {shelf.map((p) => (
                <li key={p.slug}>
                  <button type="button" aria-pressed={sel === `p:${p.slug}`} onClick={() => pick(`p:${p.slug}`)} onPointerEnter={(e) => e.pointerType === "mouse" && peek(p.slug)}>
                    <b>{p.name}</b>
                    <span>{p.short}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {scene(
          "edits",
          "night",
          <>
            <div className="panel" data-logi-ground="panel" data-logi-side="0.8">
              <h2 data-r="line">
                <span>Video is the other half</span>
              </h2>
              <div className="edit" style={{ ["--lc" as string]: editLayer.color }}>
                <h3>
                  {editLayer.name}
                  <small>{editLayer.kind}</small>
                </h3>
                <p>{editLayer.text}</p>
                <p className="edit-links">
                  {editLayer.video && (
                    <button type="button" className="textbtn" onClick={() => pick(`e:${editLayer.id}`)}>
                      Watch the clip
                    </button>
                  )}
                  <a className="go" href={editLayer.href} target="_blank" rel="noopener noreferrer">
                    {editLayer.handle}
                    <ArrowIcon size={14} />
                  </a>
                </p>
              </div>
            </div>
            <Timeline
              title="wyna_edits.aep"
              layers={editLayers}
              p={editP}
              timecode={timecode(editP)}
              ticks={editTicks}
              onScrub={(x) => {
                setPlaying(false); // it stays where you leave it
                setEditP(x);
              }}
              onLayer={(l) => {
                setPlaying(true);
                setEditP(l.start + 0.004);
              }}
              onActive={onEditActive}
              playing={playing}
              onPlay={() => setPlaying((x) => !x)}
            />
          </>
        )}

        {scene(
          "experience",
          "night",
          <>
            <div className="panel years" data-logi-ground="panel" data-logi-side="0.8">
              {YEARS.map((y) => {
                const c = yearCards[String(y)];
                return (
                  <article key={y} className={y === year ? "on" : undefined} onFocus={() => y !== year && scrubStory(yp(y + 0.02))}>
                    <h2>
                      <span className="yr">{y === 2027 ? "Now" : y}</span>
                      {c.name}
                    </h2>
                    {c.text.map((t) => (
                      <p key={t}>{t}</p>
                    ))}
                    {c.facts && (
                      <dl>
                        {c.facts.map((f) => (
                          <div key={f.k}>
                            <dt>{f.k}</dt>
                            <dd>{f.v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {c.links.map((l) => (
                      <a key={l.href} className="go" href={l.href} target="_blank" rel="noopener noreferrer">
                        {l.label}
                        <ArrowIcon size={14} />
                      </a>
                    ))}
                  </article>
                );
              })}
            </div>
            <Timeline
              title="wyna_story.aep"
              locked
              layers={storyLayers}
              p={yp(yearAt)}
              timecode={year === 2027 ? "Now" : String(year)}
              ticks={storyTicks}
              onScrub={scrubStory}
              onLayer={(l) => scrubStory(Math.min(1, l.start + 0.01))}
            />
          </>
        )}

        {scene(
          "contact",
          "sky",
          <div className="panel" data-logi-ground="panel" data-logi-side="0.8">
            <h2 className="big" data-r="line" data-logi-ground="text" data-logi-side="0.5">
              <span>{contact.heading}</span>
            </h2>
            <p>{contact.text}</p>
            <p className="mail" data-logi-ground="box" data-logi-side="1" data-logi-target="content">
              <a href={`mailto:${site.email}`}>{site.email}</a>
              <CopyEmail email={site.email} />
            </p>
            <ul className="links">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="fine">
              {site.fullName}, {site.place}
              <LocalTime timeZone={site.timeZone} />{" "}
              <button type="button" className="textbtn" data-logi-safe-zone="" onClick={() => goTo("island")}>
                Fly back to the island
              </button>
            </p>
          </div>
        )}
      </main>

      {loop && (
        // The first screen again, so scrolling on from contact runs into it.
        // Once it fills the window the page swaps back to the real one.
        <div className="scene again" ref={again} aria-hidden="true" {...({ inert: "" } as object)}>
          <div className="pin back">
            <div className="name">{name}</div>
          </div>
          <div className="pin front">{lead}</div>
          {header("again")}
        </div>
      )}

      <Sheet card={sel ? cardFor(sel) : null} onClose={closeSheet} onJump={(j) => {
          if (j.clip) showClip(j.clip);
          goTo(j.href.slice(1));
        }} />
      {Guide && <Guide motion={motion} />}
      {motion && <CurveEditor onCommit={replay} onClose={closeMotion} />}
      <Dock
        ref={dock}
        keys={KEYS}
        active={key}
        marks={marks}
        motionOpen={motion}
        onMotion={() => {
          setSel(null);
          setMotion((m) => !m);
        }}
        onJump={(i) => goTo(KEYS[i].id)}
        onScrub={(p) => {
          stopJump();
          window.scrollTo(0, yOfRail(p));
        }}
      />
    </div>
  );
}
