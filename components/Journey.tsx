"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { contact, edits, intro, now, projects, site, statusLabel } from "@/data/content";
import { cardFor, labelFor, tiktoks, worldSpots, yearCards, type Card } from "@/data/world";
import { STOPS, WORLDS, YEARS, YEAR_MAX, YEAR_MIN, activeYearOf, ease, storyFrac, storyYear, type StopId } from "./world/path";
import type { JourneyApi } from "./world/engine";
import Timeline, { type TLayer } from "./Timeline";
import ThemeToggle from "./ThemeToggle";
import LocalTime from "./LocalTime";
import CopyEmail from "./CopyEmail";
import ClassicPage from "./ClassicPage";
import { ArrowIcon, FiverrIcon, GitHubIcon, InstagramIcon, MailIcon, ResumeIcon, TikTokIcon } from "./BrandIcons";

type Mode = "boot" | "loading" | "ready" | "classic";
const N = STOPS.length;
const EXP = STOPS.findIndex((s) => s.id === "experience");
const EDITS = STOPS.findIndex((s) => s.id === "edits");
const LOOP_SECONDS = 20;

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function hostOf(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

const yp = (y: number) => (y - YEAR_MIN) / (YEAR_MAX - YEAR_MIN);
const storyLayers: TLayer[] = [
  { id: "osn", label: "OSN-K Informatics", color: "#e2b93b", start: yp(2020), end: yp(2021), keys: [0.5] },
  { id: "freelance", label: "Freelance developer", color: "#5fb37a", start: yp(2023), end: yp(YEAR_MAX), keys: [0.04, 0.3, 0.56, 0.8] },
  { id: "certs", label: "Certificates", color: "#e5484d", start: yp(2023.2), end: yp(2026.9), keys: [0.08, 0.36, 0.86] },
  { id: "mellogang", label: "Mellogang Visuals", color: "#9a7cf0", start: yp(2025), end: yp(2026), keys: [0.2, 0.7] },
  { id: "degree", label: "S.Kom, ITB STIKOM Bali", color: "#4c7ee8", start: yp(2026), end: yp(2026.95), keys: [0.6] },
];
const storyTicks = YEARS.map((y) => ({ at: yp(y), label: y === 2027 ? "Now" : `'${String(y).slice(2)}` })).concat(
  [2021, 2022].map((y) => ({ at: yp(y), label: `'${String(y).slice(2)}` }))
);
const editLayers: TLayer[] = edits.map((e) => ({ id: e.id, label: e.handle, color: e.color, start: e.start, end: e.end, keys: e.keys }));
const editTicks = [0, 4, 8, 12, 16].map((s) => ({ at: s / LOOP_SECONDS, label: `${s}s` }));

function timecode(p: number) {
  const total = p * LOOP_SECONDS;
  const s = Math.floor(total);
  const f = Math.floor((total - s) * 25);
  return `0:00:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

const yearOf = activeYearOf;

const contactLinks = [
  { id: "github", label: "GitHub", handle: site.githubHandle, href: site.github, Icon: GitHubIcon, tone: "#191815" },
  { id: "instagram", label: "Instagram", handle: `@${site.instagramHandle}`, href: site.instagram, Icon: InstagramIcon, tone: "#c13584" },
  { id: "tiktok", label: "TikTok", handle: tiktoks[1]?.handle ?? "@sketsalogika", href: tiktoks[1]?.href ?? "https://www.tiktok.com/@sketsalogika", Icon: TikTokIcon, tone: "#191815" },
  { id: "fiverr", label: "Fiverr", handle: `@${site.fiverrHandle}`, href: `https://www.fiverr.com/${site.fiverrHandle}`, Icon: FiverrIcon, tone: "#1dbf73" },
  { id: "resume", label: "Resume", handle: "One page, PDF", href: site.resume, Icon: ResumeIcon, tone: "#1f3fb4" },
  { id: "email", label: "Email", handle: site.email, href: `mailto:${site.email}`, Icon: MailIcon, tone: "#c4553a" },
].filter((l) => l.id !== "fiverr" || site.fiverrHandle);

export default function Journey() {
  const [mode, setMode] = useState<Mode>("boot");
  const [stop, setStop] = useState(0);
  const [year, setYear] = useState(YEAR_MIN);
  const [sel, setSel] = useState<string | null>(null);
  const [editP, setEditP] = useState(0.02);
  const [playing, setPlaying] = useState(true);
  const [editActive, setEditActive] = useState<string | null>(edits[0].id);

  const stage = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const secs = useRef<(HTMLElement | null)[]>([]);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const api = useRef<JourneyApi | null>(null);
  const geo = useRef({ tops: [] as number[], hs: [] as number[], loopTop: 0 });
  const anim = useRef(0);
  const selY = useRef(0);
  const reduced = useRef(false);
  const posRef = useRef(0);

  const labels = useMemo(() => {
    const ids = [
      ...worldSpots.map((s) => s.id),
      ...projects.map((p) => `p:${p.slug}`),
      ...edits.map((e) => `e:${e.id}`),
      ...YEARS.map((y) => `y:${y}`),
      "about",
      "ben",
      "c:github",
      "c:instagram",
      "c:tiktok",
      "c:fiverr",
      "c:resume",
      "c:email",
    ];
    return Object.fromEntries(ids.map((id) => [id, labelFor(id)]));
  }, []);

  // ---------- layout + scroll -> route position ----------
  const measure = useCallback(() => {
    const tops: number[] = [];
    const hs: number[] = [];
    secs.current.forEach((el, i) => {
      if (!el) return;
      tops[i] = el.offsetTop;
      hs[i] = el.offsetHeight;
    });
    geo.current = { tops: tops.slice(0, N), hs: hs.slice(0, N), loopTop: tops[N] ?? 0 };
  }, []);

  const posFromY = useCallback((y: number) => {
    const { tops, hs } = geo.current;
    let i = 0;
    while (i < N - 1 && y >= tops[i + 1]) i++;
    return i + Math.min(0.9999, Math.max(0, (y - tops[i]) / (hs[i] || 1)));
  }, []);

  const scrollToY = useCallback((y: number, smooth = true) => {
    cancelAnimationFrame(anim.current);
    const y0 = window.scrollY;
    if (!smooth || reduced.current || Math.abs(y - y0) < 4) {
      window.scrollTo(0, y);
      return;
    }
    const dur = Math.min(2400, 900 + Math.abs(y - y0) * 0.12);
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, y0 + (y - y0) * ease(k));
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, []);

  const go = useCallback(
    (i: number, smooth = true) => {
      measure();
      const { tops, hs } = geo.current;
      setSel(null);
      scrollToY(tops[i] + (i === 0 ? 0 : hs[i] * 0.03), smooth);
    },
    [measure, scrollToY]
  );

  const goHash = useCallback(
    (hash: string, smooth = true) => {
      const id = hash.replace("#", "");
      const i = STOPS.findIndex((s) => s.id === id);
      const w = WORLDS.find((x) => x.id === id);
      if (i >= 0) go(i, smooth);
      else if (w) go(w.stop, smooth);
    },
    [go]
  );

  const onScroll = useCallback(() => {
    const { tops, hs, loopTop } = geo.current;
    if (!tops.length) return;
    let y = window.scrollY;
    if (loopTop && y >= loopTop) {
      y -= loopTop;
      window.scrollTo(0, y);
    }
    const pos = posFromY(y);
    posRef.current = pos;
    api.current?.setPos(pos);
    const i = Math.floor(pos);
    const frac = pos - i;
    const st = STOPS[i];
    // which stop the header points at: switch halfway through a flight
    const shown = frac > st.dwell + (1 - st.dwell) * 0.5 ? (i + 1) % N : i;
    setStop(shown);
    if (bar.current) bar.current.style.transform = `scaleX(${pos / N})`;
    // panels fade with the camera
    let cueOn = false;
    panels.current.forEach((el, k) => {
      if (!el) return;
      let o = 0;
      if (k === i) {
        const fin = k === 0 ? 1 : Math.min(1, frac / 0.04);
        const fout = Math.min(1, Math.max(0, (st.dwell + 0.07 - frac) / 0.08));
        o = Math.min(fin, fout);
      } else if (k === (i + 1) % N) {
        o = Math.min(1, Math.max(0, (frac - 0.985) / 0.015));
      }
      // one beat at a time: the dwell part of the section is split between them
      const beats = el.querySelectorAll<HTMLElement>(".j-beat");
      if (beats.length) {
        const kk = k === i ? Math.min(1, frac / st.dwell) : 0;
        const b = Math.min(beats.length - 1, Math.floor(kk * beats.length));
        beats.forEach((x, n) => x.classList.toggle("on", n === b));
        const real = Array.from(beats).filter((x) => !x.dataset.empty).length;
        const shown = Array.from(beats).slice(0, b + 1).filter((x) => !x.dataset.empty).length;
        const step = el.querySelector(".j-step");
        if (step) step.textContent = real > 1 && shown ? `${shown}/${real}` : "";
        if (beats[b].dataset.empty) {
          if (k === i) cueOn = true;
          o = 0;
        }
      }
      el.style.opacity = String(o);
      el.style.visibility = o > 0.01 ? "visible" : "hidden";
      el.style.transform = `translateY(${(1 - o) * 14}px)`;
      el.classList.toggle("on", o > 0.5);
    });
    if (hint.current) hint.current.style.opacity = cueOn ? "1" : "0";
    // experience: scroll drives the year
    const ey = i < EXP ? YEAR_MIN : i > EXP ? YEAR_MAX : storyYear(frac);
    setYear(ey);
    if (Math.abs(y - selY.current) > 80) setSel((s) => (s ? null : s));
    void hs;
  }, [posFromY]);

  // ---------- boot ----------
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hasWebGL()) {
      setMode("classic");
      return;
    }
    if (reduced.current) setPlaying(false);
    setMode("loading");
    document.documentElement.classList.add("journey-on");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    measure();
    let raf = 0;
    const sched = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(onScroll);
    };
    const onResize = () => {
      measure();
      sched();
    };
    const onWheel = (e: WheelEvent) => {
      // scrolling up from the very top wraps around to the end of the loop
      if (window.scrollY <= 0 && e.deltaY < 0 && geo.current.loopTop) window.scrollTo(0, geo.current.loopTop - 2);
    };
    window.addEventListener("scroll", sched, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", onWheel, { passive: true });
    const onHash = () => goHash(location.hash);
    window.addEventListener("hashchange", onHash);

    let disposed = false;
    import("./world/engine").then((m) => {
      if (disposed || !stage.current || !tip.current) return;
      try {
        api.current = m.createJourney(stage.current, tip.current, {
          reduced: reduced.current,
          labels,
          onPick: (id) => {
            selY.current = window.scrollY;
            setSel(id);
          },
        });
      } catch {
        setMode("classic");
        return;
      }
      setMode("ready");
      if (location.search.includes("qa")) (window as unknown as { __j: JourneyApi | null }).__j = api.current;
      measure();
      if (location.hash) goHash(location.hash, false);
      onScroll();
    });
    onScroll();
    const onVis = () => api.current?.setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", sched);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onVis);
      document.documentElement.classList.remove("journey-on");
      api.current?.dispose();
      api.current = null;
    };
  }, [labels, measure, onScroll, goHash]);

  // ---------- selection ----------
  useEffect(() => {
    api.current?.focus(sel);
    if (!sel) return;
    selY.current = window.scrollY;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel]);

  const pickFromPanel = (id: string) => {
    selY.current = window.scrollY;
    setSel(id);
  };

  // ---------- edits timeline: its own playback ----------
  useEffect(() => {
    if (!playing || stop !== EDITS || mode !== "ready") return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setEditP((x) => (x + dt / LOOP_SECONDS) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, stop, mode]);

  const onEditActive = useCallback((id: string | null) => {
    setEditActive(id);
    api.current?.setActive("works", id);
  }, []);

  const activeYear = yearOf(year);
  useEffect(() => {
    api.current?.setActive("story", stop === EXP ? String(activeYear) : null);
  }, [activeYear, stop, mode]);

  const scrubStory = useCallback(
    (p: number) => {
      measure();
      const { tops, hs } = geo.current;
      const y = YEAR_MIN + p * (YEAR_MAX - YEAR_MIN);
      scrollToY(tops[EXP] + storyFrac(y) * hs[EXP], false);
    },
    [measure, scrollToY]
  );

  if (mode === "classic") return <ClassicPage />;

  const card: Card | null = sel ? cardFor(sel) : null;
  const shownWorld = STOPS[stop].world;
  const yc = yearCards[String(activeYear)];
  const editLayer = edits.find((e) => e.id === editActive) ?? edits[0];
  const gallery = projects.filter((p) => !p.current);
  const current = projects.filter((p) => p.current);

  const panel = (id: StopId, k: number, kicker: string, children: React.ReactNode, tl?: React.ReactNode) => (
    <div className={`j-panel${tl ? " j-wide" : ""}`} ref={(el) => void (panels.current[k] = el)} data-stop={id}>
      <div className="j-info">
        <p className="j-kicker">
          {kicker}
          <span className="j-step" aria-hidden="true" />
        </p>
        {children}
      </div>
      {tl}
    </div>
  );

  return (
    <div className={`jr mode-${mode}${sel ? " has-card" : ""}`}>
      <a className="skip" href="#code">
        Skip to work
      </a>
      <header className="jh">
        <button type="button" className="brand" onClick={() => go(0)} aria-label="wyna.dev, back to the island">
          wyna.dev
        </button>
        <nav aria-label="Worlds">
          {WORLDS.map((w, i) => (
            <a
              key={w.id}
              href={`#${STOPS[w.stop].id}`}
              className={shownWorld === i ? "on" : undefined}
              aria-current={shownWorld === i ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(w.stop);
                history.replaceState(null, "", `#${STOPS[w.stop].id}`);
              }}
            >
              <span className="j-num">0{i + 1}</span>
              {w.name}
            </a>
          ))}
        </nav>
        <ThemeToggle />
        <div className="jh-bar" aria-hidden="true">
          <i ref={bar} />
        </div>
      </header>

      <div className="j-stage" ref={stage} aria-hidden="true">
        <div className="j-tip" ref={tip} />
      </div>
      {mode === "loading" && <p className="j-loading">Loading the worlds</p>}
      <div className="j-hint" ref={hint} aria-hidden="true">
        <span className="j-cue-label">
          <span className="j-cue-mouse">Click any of these objects, or scroll</span>
          <span className="j-cue-touch">Tap any of these objects, or scroll</span>
        </span>
        <span className="j-cue-line" />
      </div>

      <main className="j-route" id="top">
        {/* 01 Island */}
        <section id="island" className="j-sec" ref={(el) => void (secs.current[0] = el)} style={{ height: `${STOPS[0].vh * 100}vh` }}>
          {panel(
            "island",
            0,
            `01 Island · ${site.place}`,
            <>
              <div className="j-beat" data-empty="1" />
              <div className="j-beat">
                <h1 className="j-name">
                  <span className="j-hi">Hi, I&apos;m</span> {site.name}
                </h1>
                <p className="j-role">{site.role}</p>
              </div>
              <div className="j-beat">
                {intro.map((p) => (
                  <p key={p} className="j-lede">
                    {p}
                  </p>
                ))}
              </div>
              <div className="j-beat">
                <p className="j-lede">Everything on this island is something I made. Tap an object to open it.</p>
                <p className="j-small">Keep scrolling and the camera flies on to the next world.</p>
              </div>
            </>
          )}
        </section>

        {/* 01 Island, right now */}
        <section id="now" className="j-sec" ref={(el) => void (secs.current[1] = el)} style={{ height: `${STOPS[1].vh * 100}vh` }}>
          {panel(
            "now",
            1,
            "01 Island · Right now",
            <>
              <div className="j-beat">
                <h2>What I&apos;m building now</h2>
                <p className="j-lede">{now}</p>
              </div>
              {current.map((p) => (
                <div className="j-beat" key={p.slug}>
                  <div className="j-now">
                    <button type="button" className="j-now-shot" onClick={() => pickFromPanel(p.slug)} aria-label={`Show ${p.name} on the island`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.shot} alt="" width={1280} height={800} loading="lazy" />
                    </button>
                    <div>
                      <h3>{p.name}</h3>
                      <p>{p.line}</p>
                      {p.live && (
                        <a href={p.live} target="_blank" rel="noopener noreferrer">
                          {hostOf(p.live)}
                          <ArrowIcon />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </section>

        {/* 02 Works, code */}
        <section id="code" className="j-sec" ref={(el) => void (secs.current[2] = el)} style={{ height: `${STOPS[2].vh * 100}vh` }}>
          {panel(
            "code",
            2,
            "02 Works · Code",
            <>
              <div className="j-beat">
                <h2>Apps I built</h2>
                <p className="j-lede">
                  {gallery.length} projects, one per frame in the gallery. The ones marked Live are running in production right now.
                </p>
              </div>
              <div className="j-beat">
              <p className="j-small">Tap a frame, or pick one here.</p>
              <ol className="j-list">
                {gallery.map((p) => (
                  <li key={p.slug}>
                    <button type="button" onClick={() => pickFromPanel(`p:${p.slug}`)} aria-pressed={sel === `p:${p.slug}`}>
                      <span className="j-list-name">{p.name}</span>
                      <span className="j-list-line">{p.line}</span>
                      <span className={`p-status s-${p.status}`}>{statusLabel[p.status]}</span>
                    </button>
                  </li>
                ))}
              </ol>
              </div>
            </>
          )}
        </section>

        {/* 02 Works, edits */}
        <section id="edits" className="j-sec" ref={(el) => void (secs.current[3] = el)} style={{ height: `${STOPS[3].vh * 100}vh` }}>
          {panel(
            "edits",
            3,
            "02 Works · Edits",
            <>
              <h2>Video is the other half</h2>
              <div className="j-layer" style={{ ["--lc" as string]: editLayer.color }}>
                <p className="j-layer-kind">{editLayer.kind}</p>
                <h3>{editLayer.name}</h3>
                <p>{editLayer.text}</p>
                <a href={editLayer.href} target="_blank" rel="noopener noreferrer">
                  Open {editLayer.handle}
                  <ArrowIcon />
                </a>
              </div>
            </>,
            <div className="j-tl">
                <Timeline
                  title="wyna_edits.aep"
                  comp={`Composition: ${editLayer.handle}`}
                  layers={editLayers}
                  p={editP}
                  timecode={timecode(editP)}
                  ticks={editTicks}
                  onScrub={(p) => setEditP(p)}
                  onLayer={(l) => setEditP(l.start + 0.004)}
                  onActive={onEditActive}
                  playing={playing}
                  onPlay={() => setPlaying((x) => !x)}
                />
                <p className="j-tl-hint">Drag the playhead to scrub. Drag a clip to move it.</p>
            </div>
          )}
        </section>

        {/* 03 Experience and about */}
        <section id="experience" className="j-sec" ref={(el) => void (secs.current[4] = el)} style={{ height: `${STOPS[4].vh * 100}vh` }}>
          {panel(
            "experience",
            4,
            "03 Experience · About",
            <>
              <h2>
                <span className="j-year">{activeYear === 2027 ? "Now" : activeYear}</span> {yc.name}
              </h2>
              <div className="j-yeartext">
                {yc.text.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                {yc.facts && (
                  <dl className="j-facts">
                    {yc.facts.map((f) => (
                      <div key={f.k}>
                        <dt>{f.k}</dt>
                        <dd>{f.v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {yc.links.map((l) => (
                  <a key={l.href} className="j-link" href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                    <ArrowIcon />
                  </a>
                ))}
              </div>
            </>,
            <div className="j-tl">
                <Timeline
                  title="wyna_story.aep"
                  comp={`Year: ${activeYear === 2027 ? "now" : activeYear}`}
                  layers={storyLayers}
                  p={yp(year)}
                  timecode={activeYear === 2027 ? "Now" : `${Math.floor(year)}`}
                  ticks={storyTicks}
                  onScrub={scrubStory}
                  onLayer={(l) => scrubStory(Math.min(1, l.start + 0.02))}
                />
                <p className="j-tl-hint">Keep scrolling, or drag the playhead through the years. Clips move too.</p>
            </div>
          )}
        </section>

        {/* 04 Contact */}
        <section id="contact" className="j-sec" ref={(el) => void (secs.current[5] = el)} style={{ height: `${STOPS[5].vh * 100}vh` }}>
          {panel(
            "contact",
            5,
            "04 Contact",
            <>
              <div className="j-beat">
              <h2>{contact.heading}</h2>
              <p className="j-lede">{contact.text}</p>
              <div className="mail-row">
                <a className="j-mail" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
                <CopyEmail email={site.email} />
              </div>
              </div>
              <div className="j-beat">
              <ul className="j-links">
                {contactLinks.map(({ id, label, handle, href, Icon, tone }) => (
                  <li key={id}>
                    <a href={href} target={href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer" style={{ ["--tone" as string]: tone }}>
                      <span className="j-ico">
                        <Icon size={22} />
                      </span>
                      <span className="j-lt">
                        <b>{label}</b>
                        <span>{handle}</span>
                      </span>
                      <ArrowIcon />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="j-small">
                Based in {site.place}
                <LocalTime timeZone={site.timeZone} />
              </p>
              </div>
            </>
          )}
        </section>

        {/* the loop back to the island */}
        <section className="j-sec j-loop" ref={(el) => void (secs.current[N] = el)} aria-hidden="true" />
      </main>

      {card && (
        <aside className="j-card" aria-label={card.name} key={sel}>
          <button type="button" className="j-close" onClick={() => setSel(null)} aria-label="Close">
            ×
          </button>
          <p className="j-kicker">{card.kind}</p>
          <h3>{card.name}</h3>
          {card.img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="j-card-img" src={card.img} alt={`Screenshot of ${card.name}`} width={1280} height={800} />
          )}
          {card.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {card.facts && (
            <dl className="j-facts">
              {card.facts.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="j-card-links">
            {card.links.map((l) => (
              <a key={l.href} href={l.href} target={l.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer">
                {l.label}
                <ArrowIcon />
              </a>
            ))}
            {card.jump && (
              <button type="button" className="j-jump" onClick={() => goHash(card.jump!.href)}>
                {card.jump.label}
              </button>
            )}
          </div>
        </aside>
      )}

      <footer className="jf">
        <p>
          © {new Date().getFullYear()} <span className="jf-full">{site.fullName}</span>
          <span className="jf-short">{site.name}</span>
        </p>
        <ul aria-label="Elsewhere">
          {contactLinks.map(({ id, label, href, Icon }) => (
            <li key={id}>
              <a href={href} target={href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer" aria-label={label} title={label}>
                <Icon size={17} />
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
