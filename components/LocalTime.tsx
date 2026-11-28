"use client";

import { useEffect, useState } from "react";

// Shows the current time in Bali so people in other time zones know
// whether I'm likely awake. Renders nothing until mounted, so the static
// HTML never ships a stale time.
export default function LocalTime({ timeZone }: { timeZone: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone,
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, [timeZone]);

  if (!time) return null;
  return (
    <span className="local-time">
      <span className="sep" aria-hidden="true"> · </span>
      {time} here (GMT+8)
    </span>
  );
}
