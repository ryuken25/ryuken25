"use client";

import { useEffect, useRef, useState } from "react";
import type { Card } from "@/data/world";
import { cast } from "@/lib/cast";
import { ArrowIcon } from "./BrandIcons";

// Details for a clicked object or list row. Not modal: the scene stays usable.
export default function Sheet({ card, onClose, onJump }: { card: Card | null; onClose(): void; onJump(jump: { href: string; clip?: string }): void }) {
  const [shown, setShown] = useState<Card | null>(card); // keeps the text while it slides out
  const title = useRef<HTMLHeadingElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (card) setShown(card);
  }, [card]);

  useEffect(() => {
    if (!card) return;
    const from = document.activeElement as HTMLElement | null;
    if (from && !box.current?.contains(from)) back.current = from;
    title.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const el = box.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      if (el?.contains(document.activeElement)) back.current?.focus({ preventScroll: true });
    };
  }, [card, onClose]);

  // a clip counts as playing for the characters only while it can be heard
  const loud = useRef(false);
  const heard = (on: boolean) => {
    if (on === loud.current) return;
    loud.current = on;
    cast.emit("video:playing", on);
  };
  const video = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    heard(!v.paused && !v.ended && !v.muted && v.volume > 0);
  };
  const open = !!card;
  useEffect(() => {
    if (!open) return;
    return () => heard(false);
  }, [open, card?.video]);

  const c = card ?? shown;
  return (
    <aside className={`sheet${card ? " open" : ""}`} ref={box} aria-hidden={!card} aria-label={c?.name}>
      {c && (
        <>
          <button type="button" className="x" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
          {c.video && (
            <video key={c.video} onPlay={video} onPause={video} onEnded={video} onVolumeChange={video} src={c.video} poster={c.img} muted playsInline loop controls autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches} aria-label={`Five seconds from ${c.name}`} />
          )}
          {c.img && !c.video && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c.img} src={c.img} className={c.portrait ? "portrait" : undefined} alt={c.portrait ? "Winayagatar Arya in a dark suit" : `Screenshot of ${c.name}`} width={c.portrait ? 480 : 1280} height={c.portrait ? 640 : 800} />
          )}
          <h2 ref={title} tabIndex={-1}>
            {c.name}
          </h2>
          <p className="sheet-kind">{c.kind}</p>
          <p>{c.text[0]}</p>
          <div className="sheet-links">
            {c.links.map((l) => (
              <a key={l.href} className="go" href={l.href} target={l.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer">
                {l.label}
                <ArrowIcon size={14} />
              </a>
            ))}
            {c.jump && (
              <button type="button" className="textbtn" onClick={() => onJump(c.jump!)}>
                {c.jump.label}
              </button>
            )}
          </div>
          {c.text.slice(1).map((t) => (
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
        </>
      )}
    </aside>
  );
}
