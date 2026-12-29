// What every clickable thing in the 3D worlds opens. Keep copy plain, no em dashes.
import { about, credentials, edits, experience, projects, site, stack, statusLabel } from "./content";

export type SpotId = "farm" | "warkop" | "camera" | "tirta" | "cat" | "phone" | "books" | "mail";

export interface WorldSpot {
  id: SpotId;
  object: string; // what you see on the island
  name: string;
  kind: string;
  text: string;
  link?: { label: string; href: string };
  jump?: { label: string; href: string; clip?: string };
}

export const worldSpots: WorldSpot[] = [
  {
    id: "warkop",
    object: "The warung",
    name: "Warkop Mangsiko",
    kind: "Client work",
    text: "Website for a small family warung in Candikuning, Bedugul that smokes its own beef brisket and chicken. Menu, story, opening hours, Indonesian and English, and booking that lands straight in their WhatsApp.",
    link: { label: "warkopmangsiko.com", href: "https://warkopmangsiko.com" },
    jump: { label: "See the project", href: "#work-warkop" },
  },
  {
    id: "farm",
    object: "The rice terraces",
    name: "Wyna Farm",
    kind: "Live",
    text: "A planting simulator for farmers in the Bali highlands. Pick a crop and a place, like Bedugul at 1,232 m, and it runs the season on a 16-day weather forecast, then climate averages, and warns you about what will go wrong.",
    link: { label: "pertanian.wyna.dev", href: "https://pertanian.wyna.dev/" },
    jump: { label: "See it in the gallery", href: "#code" },
  },
  {
    id: "camera",
    object: "The camera",
    name: "Mellogang Visuals",
    kind: "Client work, plus VFX",
    text: "Website and ordering system for a photo and video studio in Denpasar. Some of the VFX edits in their films are mine too.",
    link: { label: "mellogang.wyna.dev", href: "https://mellogang.wyna.dev/" },
    jump: { label: "See the edit timeline", href: "#edits", clip: "mellogang-vfx" },
  },
  {
    id: "tirta",
    object: "Tirta",
    name: "Emang Sengaja",
    kind: "TikTok, 3D clay animation",
    text: "Clay-style 3D animation I make with my partner. Each episode asks why an everyday object is made the way it is.",
    link: { label: "@emangsengaja.animation", href: "https://www.tiktok.com/@emangsengaja.animation" },
    jump: { label: "See the edit timeline", href: "#edits", clip: "sengaja" },
  },
  {
    id: "cat",
    object: "Ben and the easel",
    name: "Sketsa Logika",
    kind: "TikTok, 2D and 3D animation",
    text: "Short animations that mix 2D and 3D, starring a character called Logi. Ben the cat is credited as research partner. That's him.",
    link: { label: "@sketsalogika", href: "https://www.tiktok.com/@sketsalogika" },
    jump: { label: "See the edit timeline", href: "#edits", clip: "sketsa" },
  },
  {
    id: "phone",
    object: "The phone on a ring light",
    name: "Moment Nyelip",
    kind: "Clipping channel and service",
    text: "I find the small moments buried in long videos and cut them into short ones. It started as my TikTok channel, and now you can order clips on its website.",
    link: { label: "momentnyelip.my.id", href: "https://momentnyelip.my.id" },
    jump: { label: "See the project", href: "#work-momentnyelip" },
  },
  {
    id: "books",
    object: "The books and lantern",
    name: "Kenshi Kaigo",
    kind: "Live",
    text: "Exam prep for Japan's caregiver certification (介護福祉士), readable in kanji, kanji with furigana, or Indonesian. 13 sections, 152 levels.",
    link: { label: "kaigo.wyna.dev", href: "https://kaigo.wyna.dev" },
    jump: { label: "See the project", href: "#work-kaigo" },
  },
  {
    id: "mail",
    object: "The mailbox",
    name: "Say hi",
    kind: "Contact",
    text: "I take freelance and contract work, and I'm open to full-time roles. Email is the fastest way to reach me.",
    link: { label: "atar@wyna.dev", href: "mailto:atar@wyna.dev" },
    jump: { label: "Go to contact", href: "#contact" },
  },
];

export interface Card {
  kind: string;
  name: string;
  text: string[];
  img?: string;
  portrait?: boolean; // img is a photo of a person, not a screenshot
  video?: string; // looped, muted, 9:16
  facts?: { k: string; v: string }[];
  links: { label: string; href: string }[];
  jump?: { label: string; href: string; clip?: string };
}

export const tiktoks = edits.filter((e) => e.href.includes("tiktok"));

// What happened in each year of the Experience world.
export const yearCards: Record<string, Card> = {
  "2020": {
    kind: "2020",
    name: "2nd place, OSN‑K Informatics",
    text: ["Regency round of the national science olympiad for informatics, in Tabanan."],
    links: [],
  },
  "2023": {
    kind: "2023",
    name: "Freelance starts",
    text: [experience[0].text, ...experience[0].points.slice(0, 2)],
    facts: [{ k: "Certificate", v: `${credentials[2].what}, ${credentials[2].who}` }],
    links: [],
  },
  "2024": {
    kind: "2024",
    name: credentials[3].what,
    text: [`A certificate from ${credentials[3].who}, taken alongside client work.`],
    links: [],
  },
  "2025": {
    kind: "2025",
    name: experience[1].where.split(",")[0],
    text: [experience[1].text, ...experience[1].points],
    facts: [{ k: "Role", v: experience[1].role }],
    links: [{ label: "mellogang.wyna.dev", href: "https://mellogang.wyna.dev/" }],
  },
  "2026": {
    kind: "2026",
    name: "S.Kom, Information Systems",
    text: [experience[2].text],
    facts: [
      { k: "Degree", v: `${credentials[0].what}, ${credentials[0].who}` },
      { k: "Certificate", v: `${credentials[1].what}, ${credentials[1].who}, ${credentials[1].when}` },
    ],
    links: [],
  },
  "2027": {
    kind: "Now",
    name: "About me",
    text: about,
    facts: [{ k: "Stack", v: stack.join(", ") }],
    links: [{ label: "Resume, PDF", href: site.resume }],
  },
};

function hostOf(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function cardFor(rawId: string): Card | null {
  const id = rawId.split("~")[0];
  const ws = worldSpots.find((s) => s.id === id);
  if (ws) return { kind: ws.kind, name: ws.name, text: [ws.text], links: ws.link ? [ws.link] : [], jump: ws.jump };
  if (id.startsWith("p:")) {
    const p = projects.find((x) => x.slug === id.slice(2));
    if (!p) return null;
    const links = [];
    if (p.live) links.push({ label: hostOf(p.live), href: p.live });
    if (p.repo && p.repo !== site.github) links.push({ label: "Source", href: p.repo });
    return {
      kind: statusLabel[p.status],
      name: p.name,
      text: [p.line, ...p.notes],
      img: p.shot,
      facts: [
        { k: "My part", v: p.role },
        { k: "Built with", v: p.stack.join(", ") },
      ],
      links,
    };
  }
  if (id.startsWith("e:")) {
    const e = edits.find((x) => x.id === id.slice(2));
    if (!e) return null;
    return { kind: e.kind, name: e.name, text: [e.text], img: e.poster, video: e.video, links: [{ label: e.handle, href: e.href }] };
  }
  if (id.startsWith("y:")) return yearCards[id.slice(2)] ?? null;
  if (id === "about") return { ...yearCards["2027"], img: site.photo, portrait: true };
  if (id === "ben")
    return {
      kind: "Research partner",
      name: "Ben",
      text: ["My cat. He is credited as research partner on Sketsa Logika."],
      links: [{ label: "@sketsalogika", href: "https://www.tiktok.com/@sketsalogika" }],
    };
  const contactCards: Record<string, Card> = {
    "c:github": { kind: "GitHub", name: site.githubHandle, text: ["Source code for the public projects."], links: [{ label: `github.com/${site.githubHandle}`, href: site.github }] },
    "c:linkedin": { kind: "LinkedIn", name: site.fullName, text: ["Work history, projects and certificates."], links: [{ label: hostOf(site.linkedin).replace("www.", ""), href: site.linkedin }] },
    "c:instagram": { kind: "Instagram", name: `@${site.instagramHandle}`, text: ["My personal account."], links: [{ label: `@${site.instagramHandle}`, href: site.instagram }] },
    "c:tiktok": { kind: "TikTok", name: "Three channels", text: ["Clips, 2D and 3D animation with Logi, and clay animation made with my partner."], links: tiktoks.map((e) => ({ label: e.handle, href: e.href })) },
    "c:fiverr": { kind: "Fiverr", name: `@${site.fiverrHandle}`, text: ["Order a website or a promo video as a fixed-price gig."], links: [{ label: `fiverr.com/${site.fiverrHandle}`, href: `https://www.fiverr.com/${site.fiverrHandle}` }] },
    "c:resume": { kind: "Resume", name: "One page, PDF", text: ["Experience, projects, education and certificates on one page."], links: [{ label: "Open resume.pdf", href: site.resume }] },
    "c:email": { kind: "Email", name: site.email, text: ["I take freelance and contract work, and I'm open to full-time roles. Email is the fastest way to reach me."], links: [{ label: `Write to ${site.email}`, href: `mailto:${site.email}` }] },
  };
  return contactCards[id] ?? null;
}

// Short hover labels for the 3D objects.
export function labelFor(id: string) {
  const ws = worldSpots.find((s) => s.id === id);
  if (ws) return ws.object;
  const c = cardFor(id);
  if (!c) return id;
  if (id.startsWith("y:")) return id === "y:2027" ? "Now" : id.slice(2);
  if (id.startsWith("c:")) return c.kind;
  return c.name;
}
