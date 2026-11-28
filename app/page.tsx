import {
  about,
  contact,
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
        <summary>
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

export default function Home() {
  const liveCount = projects.filter((p) => p.status === "live" || p.status === "client").length;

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
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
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

        <section id="work" className="section wrap" aria-labelledby="work-h">
          <div className="section-head">
            <h2 id="work-h">Work</h2>
            <p className="section-note">
              {projects.length} projects, {liveCount} of them live. Open any row for the details.
            </p>
          </div>
          <ol className="projects">
            {projects.map((p, i) => (
              <ProjectRow key={p.slug} p={p} i={i} />
            ))}
          </ol>
        </section>

        <section id="experience" className="section wrap" aria-labelledby="exp-h">
          <div className="section-head">
            <h2 id="exp-h">Experience</h2>
          </div>
          <ol className="jobs">
            {experience.map((j) => (
              <li className="job" key={j.role}>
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
          <div className="about">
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

        <section id="contact" className="section contact wrap" aria-labelledby="contact-h">
          <h2 id="contact-h">{contact.heading}</h2>
          <p>{contact.text}</p>
          <a className="big-mail" href={`mailto:${site.email}`}>
            {site.email}
          </a>
          <ul className="contact-links">
            <li>
              <a href={site.github} target="_blank" rel="noopener noreferrer">
                github.com/{site.githubHandle}
                <Arrow />
              </a>
            </li>
            <li>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer">
                instagram.com/{site.instagramHandle}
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
        </section>
      </main>

      <footer className="foot wrap">
        <p>Made in Tabanan, Bali. © {new Date().getFullYear()} {site.fullName}.</p>
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
