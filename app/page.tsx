import {
  about,
  contact,
  edits,
  credentials,
  experience,
  intro,
  now,
  projects,
  site,
  stack,
  statusLabel,
  type Project,
} from "@/data/content";
import ThemeToggle from "@/components/ThemeToggle";
import LocalTime from "@/components/LocalTime";
import HoverPreview from "@/components/HoverPreview";
import Reveal from "@/components/Reveal";
import CopyEmail from "@/components/CopyEmail";
import World from "@/components/World";
import EditTimeline from "@/components/EditTimeline";

function hostOf(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path d="M3 9L9 3M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ProjectRow({ p, i }: { p: Project; i: number }) {
  return (
    <li>
      <details className="project" id={p.slug}>
        <summary data-shot={p.shot}>
          <span className="p-num">{String(i + 1).padStart(2, "0")}</span>
          <span className="p-name">{p.name}</span>
          <span className="p-line">{p.line}</span>
          <span className={`p-status s-${p.status}`}>{statusLabel[p.status]}</span>
          <span className="p-toggle" aria-hidden="true" />
        </summary>
        <div className="p-body">
          <div className="p-notes">
            {p.notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
            {p.shot && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="p-shot"
                src={p.shot}
                alt={`Screenshot of ${p.name}`}
                width={1280}
                height={800}
                loading="lazy"
              />
            )}
          </div>
          <dl className="p-meta">
            <div>
              <dt>My part</dt>
              <dd>{p.role}</dd>
            </div>
            <div>
              <dt>Built with</dt>
              <dd>{p.stack.join(", ")}</dd>
            </div>
            {(p.live || p.repo) && (
              <div>
                <dt>Links</dt>
                <dd className="p-links">
                  {p.live && (
                    <a href={p.live} target="_blank" rel="noopener noreferrer">
                      {hostOf(p.live)}
                      <Arrow />
                    </a>
                  )}
                  {p.repo && (
                    <a href={p.repo} target="_blank" rel="noopener noreferrer">
                      {p.repo.endsWith("/ryuken25") ? "GitHub profile" : "Source on GitHub"}
                      <Arrow />
                    </a>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </details>
    </li>
  );
}

function Featured({ p, i }: { p: Project; i: number }) {
  return (
    <article className={`feat${i % 2 ? " flip" : ""}`} data-reveal>
      <a
        className="feat-shot"
        href={p.live}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${p.name}`}
        tabIndex={-1}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.shot} alt={`Screenshot of ${p.name}`} width={1280} height={800} loading="lazy" />
      </a>
      <div className="feat-text">
        <p className="feat-num">
          {String(i + 1).padStart(2, "0")}
          <span className={`p-status s-${p.status}`}>{statusLabel[p.status]}</span>
        </p>
        <h3>{p.name}</h3>
        <p className="feat-line">{p.line}</p>
        <p className="feat-note">{p.notes[p.notes.length > 1 ? 1 : 0]}</p>
        <p className="feat-stack">{p.stack.join(" / ")}</p>
        <p className="p-links">
          {p.live && (
            <a href={p.live} target="_blank" rel="noopener noreferrer">
              {hostOf(p.live)}
              <Arrow />
            </a>
          )}
          {p.repo && (
            <a href={p.repo} target="_blank" rel="noopener noreferrer">
              Source
              <Arrow />
            </a>
          )}
        </p>
      </div>
    </article>
  );
}

export default function Home() {
  const liveCount = projects.filter((p) => ["live", "client", "current"].includes(p.status)).length;
  const featured = projects.filter((p) => p.featured);
  const current = projects.filter((p) => p.current);
  const rest = projects.filter((p) => !p.featured && !p.current);

  return (
    <>
      <a className="skip" href="#work">
        Skip to work
      </a>

      <header className="top wrap">
        <a className="brand" href="#top" aria-label="wyna.dev, back to top">
          wyna.dev
        </a>
        <nav aria-label="Sections">
          <a href="#island">Island</a>
          <a href="#work">Work</a>
          <a href="#edits">Edits</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <ThemeToggle />
      </header>

      <main id="top">
        <section className="hero wrap" aria-labelledby="name">
          <div className="hero-head">
            <p className="kicker">
              {site.role}
              <span className="sep" aria-hidden="true"> · </span>
              {site.place}
              <LocalTime timeZone={site.timeZone} />
            </p>
            <h1 id="name">
              Winayagatar
              <br />
              Arya
            </h1>
          </div>
          <div className="hero-text">
            {intro.map((t) => (
              <p className="lede" key={t}>
                {t}
              </p>
            ))}
            <ul className="hero-links">
              <li>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <a href={site.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                  <Arrow />
                </a>
              </li>
              <li>
                <a href={site.resume} target="_blank" rel="noopener noreferrer">
                  Resume (PDF)
                  <Arrow />
                </a>
              </li>
            </ul>
            <aside className="now" aria-label="What I'm doing now">
              <span className="label">Now</span>
              <p>{now}</p>
            </aside>
          </div>

          <figure className="portrait">
            <picture>
              <source srcSet={site.photoWebp} type="image/webp" />
              <img src={site.photo} alt={site.photoAlt} width={760} height={1014} />
            </picture>
            <figcaption>I Made Winayagatar Arya Bhanu. Atar is fine.</figcaption>
          </figure>
        </section>

        <section id="island" className="island-sec wrap" aria-labelledby="island-h">
          <div className="section-head">
            <h2 id="island-h">A small island</h2>
            <p className="section-note">Everything I'm making, on one floating rock above Tabanan.</p>
          </div>
          <World />
        </section>

        <section id="now" className="section wrap" aria-labelledby="now-h">
          <div className="section-head">
            <h2 id="now-h">Right now</h2>
            <p className="section-note">What I'm building at the moment.</p>
          </div>
          <div className="currents">
            {current.map((p) => (
              <article className="current" key={p.slug} data-reveal>
                <a className="feat-shot" href={p.live} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.shot} alt={`Screenshot of ${p.name}`} width={1280} height={800} loading="lazy" />
                </a>
                <p className="feat-num">
                  <span className={`p-status s-${p.status}`}>{statusLabel[p.status]}</span>
                </p>
                <h3>{p.name}</h3>
                <p className="feat-line">{p.line}</p>
                {p.notes.map((n) => (
                  <p className="feat-note" key={n}>
                    {n}
                  </p>
                ))}
                <p className="feat-stack">{p.stack.join(" / ")}</p>
                {p.live && (
                  <p className="p-links">
                    <a href={p.live} target="_blank" rel="noopener noreferrer">
                      {hostOf(p.live)}
                      <Arrow />
                    </a>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="work" className="section wrap" aria-labelledby="work-h">
          <div className="section-head">
            <h2 id="work-h">Selected work</h2>
            <p className="section-note">
              {projects.length} projects, {liveCount} of them live.
            </p>
          </div>
          <div className="feats">
            {featured.map((p, i) => (
              <Featured key={p.slug} p={p} i={i} />
            ))}
          </div>

          <div className="more" data-reveal>
            <div className="more-head">
              <h3>Everything else</h3>
              <p className="section-note">Open a row for the details.</p>
            </div>
            <HoverPreview>
              <ol className="projects">
                {rest.map((p, i) => (
                  <ProjectRow key={p.slug} p={p} i={i + featured.length} />
                ))}
              </ol>
            </HoverPreview>
          </div>
        </section>

        <section id="edits" className="section wrap" aria-labelledby="edits-h">
          <div className="section-head">
            <h2 id="edits-h">Edits</h2>
            <p className="section-note">Video is the other half. Click a layer, or drag the playhead.</p>
          </div>
          <p className="edits-intro" data-reveal>
            Besides code I edit video: three TikTok channels I'm growing, and some of the VFX for Mellogang Visuals.
          </p>
          <div data-reveal>
            <EditTimeline layers={edits} />
          </div>
        </section>

        <section id="experience" className="section wrap" aria-labelledby="exp-h">
          <div className="section-head">
            <h2 id="exp-h">Experience</h2>
          </div>
          <ol className="jobs">
            {experience.map((j) => (
              <li className="job" key={j.role} data-reveal>
                <p className="job-years">{j.years}</p>
                <div>
                  <h3>{j.role}</h3>
                  <p className="job-where">{j.where}</p>
                  <p className="job-text">{j.text}</p>
                  {j.points.length > 0 && (
                    <ul>
                      {j.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="about" className="section wrap" aria-labelledby="about-h">
          <div className="section-head">
            <h2 id="about-h">About</h2>
          </div>
          <div className="about" data-reveal>
            <div className="about-text">
              {about.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
            <div className="about-side">
              <h3>What I work with</h3>
              <p className="stack">{stack.join(", ")}.</p>
              <h3>Papers and prizes</h3>
              <ul className="creds">
                {credentials.map((c) => (
                  <li key={c.what}>
                    <span className="c-what">{c.what}</span>
                    <span className="c-who">
                      {c.who}, {c.when}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

      </main>

      <section id="contact" className="contact" aria-labelledby="contact-h">
        <div className="wrap contact-inner">
          <div className="contact-main" data-reveal>
            <p className="contact-label">Contact</p>
            <h2 id="contact-h">{contact.heading}</h2>
            <p className="contact-text">{contact.text}</p>
            <div className="mail-row">
              <a className="big-mail" href={`mailto:${site.email}`}>
                {site.email}
              </a>
              <CopyEmail email={site.email} />
            </div>
          </div>
          <ul className="contact-list" data-reveal>
            <li>
              <span>GitHub</span>
              <a href={site.github} target="_blank" rel="noopener noreferrer">
                {site.githubHandle}
                <Arrow />
              </a>
            </li>
            <li>
              <span>Instagram</span>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer">
                {site.instagramHandle}
                <Arrow />
              </a>
            </li>
            <li>
              <span>Resume</span>
              <a href={site.resume} target="_blank" rel="noopener noreferrer">
                One page, PDF
                <Arrow />
              </a>
            </li>
            <li>
              <span>Based in</span>
              <span className="c-val">
                {site.place}
                <LocalTime timeZone={site.timeZone} />
              </span>
            </li>
          </ul>
        </div>
        <footer className="foot wrap">
          <p>Made in Tabanan, Bali. © {new Date().getFullYear()} {site.fullName}.</p>
          <a href="#top">Back to top</a>
        </footer>
      </section>
      <Reveal />
    </>
  );
}
