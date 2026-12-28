"use client";

// A clip with the same controls as the edits timeline: play, timecode, a
// playhead on a track. The browser's own video bar is not used.

import { useRef, useState } from "react";

interface Props {
  src: string;
  poster?: string;
  label: string;
  onHeard(on: boolean): void;
}

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ClipPlayer({ src, poster, label, onHeard }: Props) {
  const v = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [t, setT] = useState(0);
  const [len, setLen] = useState(0);

  function sync() {
    const el = v.current;
    if (!el) return;
    setPlaying(!el.paused);
    setMuted(el.muted);
    onHeard(!el.paused && !el.ended && !el.muted && el.volume > 0);
  }
  function toggle() {
    const el = v.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  return (
    <div className="clip">
      <video
        ref={v}
        src={src}
        poster={poster}
        muted
        playsInline
        loop
        autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches}
        aria-label={label}
        onClick={toggle}
        onPlay={sync}
        onPause={sync}
        onEnded={sync}
        onVolumeChange={sync}
        onLoadedMetadata={(e) => setLen(e.currentTarget.duration)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
      />
      <div className="clip-bar">
        <button type="button" className="clip-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          <svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true">
            <path d={playing ? "M2 1h3v10H2zM7 1h3v10H7z" : "M2 1l9 5-9 5z"} fill="currentColor" />
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={len || 1}
          step={0.05}
          value={t}
          aria-label="Position in the clip"
          aria-valuetext={`${time(t)} of ${time(len)}`}
          onChange={(e) => {
            const at = Number(e.target.value);
            if (v.current) v.current.currentTime = at;
            setT(at);
          }}
        />
        <span className="clip-tc" aria-hidden="true">
          {time(t)}
        </span>
        <button
          type="button"
          className="clip-sound"
          aria-pressed={!muted}
          onClick={() => {
            if (v.current) v.current.muted = !v.current.muted;
          }}
        >
          Sound
        </button>
      </div>
    </div>
  );
}
