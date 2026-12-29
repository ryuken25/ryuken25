import { projects, type Project } from "@/data/content";
import { ArrowIcon } from "./BrandIcons";

const ORDER = ["nihongoin", "menaut", "kaigo", "warkop", "kodemeja", "momentnyelip", "mellogang"];
export const bands = ORDER.map((slug) => projects.find((p) => p.slug === slug)!);

export function hostOf(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function Band({ p, first }: { p: Project; first: boolean }) {
  const b = p.band!;
  return (
    <article className={`band ${b.layout}${b.dark ? " on-dark" : ""}`} id={`work-${p.slug}`} tabIndex={-1} style={{ ["--c" as string]: b.color, ["--night" as string]: b.night }}>
      <div className="band-in">
        <h3 className="band-name" data-r="line" data-logi-ground="text" data-logi-side="0.05">
          <span>{p.name}</span>
        </h3>
        <div className="band-text">
          <p className="band-line" data-logi-ground="line" data-logi-side="0.95">{p.line}</p>
          {p.notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
          <dl>
            <div>
              <dt>My part</dt>
              <dd>{p.role}</dd>
            </div>
            <div>
              <dt>Built with</dt>
              <dd>{p.stack.join(", ")}</dd>
            </div>
          </dl>
          <p className="band-links">
            <a className="go" href={p.live} target="_blank" rel="noopener noreferrer">
              {hostOf(p.live!)}
              <ArrowIcon size={15} />
            </a>
            {p.repo && (
              <a className="src" href={p.repo} target="_blank" rel="noopener noreferrer">
                Source
              </a>
            )}
          </p>
        </div>
        <div className="shots" data-n={b.shots.length}>
          {b.shots.map((s, i) => (
            <figure key={s.src} className={s.h > s.w ? "tall" : "land"} data-r="wipe" data-logi-ground="shot" data-logi-edge="" data-logi-target={i ? undefined : "content"} style={{ ["--d" as string]: `${i * 110}ms` }}>
              <div className="shot" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={s.alt} width={s.w} height={s.h} loading={first ? "eager" : "lazy"} fetchPriority="low" decoding="async" />
              </div>
              {s.caption && <figcaption>{s.caption}</figcaption>}
            </figure>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function Bands() {
  return (
    <>
      {bands.map((p, i) => (
        <Band key={p.slug} p={p} first={i === 0} />
      ))}
    </>
  );
}
