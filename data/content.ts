// Everything the page says lives here. Keep it plain and first person.
// House rule: no em dashes in visible copy.

export const SITE_URL = "https://wyna.dev";

export const site = {
  name: "Winayagatar Arya",
  shortName: "Winayagatar",
  fullName: "I Made Winayagatar Arya Bhanu",
  role: "Full-stack and automation developer",
  place: "Tabanan, Bali",
  timeZone: "Asia/Makassar", // WITA, GMT+8
  email: "atar@wyna.dev",
  github: "https://github.com/ryuken25",
  githubHandle: "ryuken25",
  instagram: "https://instagram.com/__winatar",
  instagramHandle: "__winatar",
  resume: "/resume.pdf",
  photo: "/arya.jpg",
  photoWebp: "/arya.webp",
  photoAlt: "Winayagatar in a dark suit against a blue backdrop.",
  metaTitle: "Winayagatar Arya, full-stack and automation developer",
  metaDescription:
    "I build web apps and the automation behind them from Tabanan, Bali. Seven apps live in production and 50+ client bots shipped since 2023.",
} as const;

export const intro = [
  "I build web apps and the automation that runs behind them, mostly for clients. Seven of those apps are live right now, and I've shipped more than 50 bots since 2023."
];

export const now =
  "Teaching a FastAPI service to turn songs into chord charts (Kenshi Chord), and looking after the seven apps below.";

export type Status = "live" | "client" | "building" | "private" | "side";

export const statusLabel: Record<Status, string> = {
  live: "Live",
  client: "Client",
  building: "Building",
  private: "Private",
  side: "Side project",
};

export interface Project {
  slug: string;
  name: string;
  status: Status;
  line: string;
  notes: string[];
  built?: string[];
  role: string;
  stack: string[];
  live?: string;
  repo?: string;
  shot?: string;
  featured?: boolean;
}

export const projects: Project[] = [
  {
    slug: "kaigo",
    shot: "/work/kaigo.webp",
    featured: true,
    name: "Kenshi Kaigo",
    status: "live",
    line: "Exam prep for Japan's caregiver certification (介護福祉士), with Indonesian support.",
    notes: [
      "13 sections, 152 levels and six years of mock exams. Every question can be read three ways: kanji only, kanji with furigana, or Indonesian.",
      "The browser's own ruby layout let furigana collide, and Safari put the readings somewhere different from Chrome. So I wrote the ruby layout myself with flexbox, and now the readings sit in the same place in every browser.",
    ],
    role: "Everything: product, frontend, data model, browser QA, deploys.",
    stack: ["React", "Vite", "Supabase", "Vercel Functions"],
    live: "https://kaigo.wyna.dev",
    repo: "https://github.com/ryuken25/kenshi-kaigo-e-learning",
  },
  {
    slug: "questpay",
    shot: "/work/questpay.webp",
    featured: true,
    name: "QuestPay",
    status: "live",
    line: "A checkout desk for Web3 creators. Order in, payment confirmed, funds released.",
    notes: [
      "Creators were tracking briefs, payment status and delivery in different places. QuestPay keeps the order, the payment and the release in one flow, backed by Postgres.",
    ],
    role: "Solo. Schema, interface, payment and release flow, production deploy, and I still run it.",
    stack: ["Next.js", "TypeScript", "Neon Postgres"],
    live: "https://kenshi-questpay.vercel.app",
    repo: "https://github.com/ryuken25/kenshi-questpay",
  },
  {
    slug: "mellogang",
    shot: "/work/mellogang.webp",
    featured: true,
    name: "Mellogang Visuals",
    status: "client",
    line: "Website and ordering system for a photo and video studio in Bali.",
    notes: [
      "Two builds for the same studio. The public site shows their film and stills work, one page per project, in Indonesian and English with light and dark themes. Booking fills in a form and hands it straight to WhatsApp.",
      "Separately, an ordering and production-tracking app: Admin, Editor and Client roles, OTP and Google sign-in, payment checks, shoot scheduling and PDF invoices.",
    ],
    role: "Sole developer on both, from requirements to deploy.",
    stack: ["CodeIgniter 4", "PHP", "MySQL", "vanilla JS"],
    live: "https://mellogang.vercel.app/",
    repo: "https://github.com/ryuken25/mellogangvisuals",
  },
  {
    slug: "notes",
    name: "Kenshi Notes",
    status: "live",
    line: "Obsidian-style notes app on a real Postgres backend.",
    notes: [
      "Notes are saved to Neon Postgres, so they survive a refresh, a new device and a long session.",
    ],
    role: "Architecture, UI, persistence and deploy.",
    stack: ["Next.js 16", "Neon Postgres"],
    live: "https://kenshi-notes.vercel.app",
    repo: "https://github.com/ryuken25/kenshi2k-notes",
  },
  {
    slug: "ganga",
    shot: "/work/ganga.webp",
    name: "Ganga Schedule Universal",
    status: "live",
    line: "A class schedule that changes its look with the season.",
    notes: [
      "Same timetable all year, but the interface follows the time of year so it doesn't feel like a frozen school dashboard.",
    ],
    role: "Full-stack build and the interface.",
    stack: ["TypeScript", "Next.js", "Neon"],
    live: "https://ganga-schedule-universal.vercel.app",
    repo: "https://github.com/ryuken25/ganga-schedule-universal",
  },
  {
    slug: "downloader",
    shot: "/work/downloader.webp",
    name: "Kenshi Downloader",
    status: "live",
    line: "Media downloader with a visible queue and server-side fetching.",
    notes: [
      "You can see what's queued, what's downloading and what's done, instead of staring at one form and hoping.",
    ],
    role: "Interface and full-stack build.",
    stack: ["Next.js", "TypeScript"],
    live: "https://kenshi-downloader.vercel.app",
    repo: "https://github.com/ryuken25/kenshi-downloader",
  },
  {
    slug: "zano",
    shot: "/work/zano.webp",
    name: "Zano OCR",
    status: "live",
    line: "Upload a photo of a document, get clean structured text back.",
    notes: [
      "Plain OCR output is messy, so the text goes through an LLM pass that puts it into a structure people can actually use.",
    ],
    role: "Frontend, API integration and deploy.",
    stack: ["Next.js", "OCR", "LLM API"],
    live: "https://zano-ocr.vercel.app",
    repo: "https://github.com/ryuken25/zano-ocr",
  },
  {
    slug: "bots",
    name: "Automation bots",
    status: "private",
    line: "50+ bots for clients: scraping, Telegram and web flows, bulk jobs, multi-account work.",
    notes: [
      "Most of this is private client work, so there's nothing public to link. I'm happy to walk through how they work in an interview.",
      "Typical jobs: browser automation and scraping with Playwright, Telegram and web task flows, scheduled and bulk-processing runs.",
    ],
    role: "Design, build, debugging and handover.",
    stack: ["Python", "Node.js", "Playwright"],
  },
  {
    slug: "chord",
    name: "Kenshi Chord",
    status: "building",
    line: "Turn a song into a chord chart a musician can play from.",
    notes: [
      "Still in progress. A FastAPI backend runs the audio through Whisper and chord-recognition models. A transcript alone isn't enough, so most of the work right now is model experiments.",
    ],
    role: "Research, backend and model integration.",
    stack: ["Python", "FastAPI", "Whisper", "ML"],
    repo: "https://github.com/ryuken25/kenshi-chord",
  },
  {
    slug: "verse",
    shot: "/work/verse.webp",
    name: "VERSE",
    status: "side",
    line: "3D Web3 landing page with scroll-driven camera moves, made for a VERSE Weekly jam.",
    notes: [
      "A landing page you move through instead of read. The camera follows your scroll through a 3D scene.",
    ],
    role: "Creative frontend and interaction.",
    stack: ["Three.js", "React Three Fiber", "Next.js"],
    live: "https://verse.wyna.dev",
    repo: "https://github.com/ryuken25/verse",
  },
  {
    slug: "shipos",
    name: "ShipOS",
    status: "side",
    line: "My own dashboard for keeping deploys and client work in one place.",
    notes: [
      "Small details kept getting lost between chats, terminals and separate dashboards, so I started building one screen for all of it.",
    ],
    role: "Product structure and interface.",
    stack: ["Next.js", "Postgres"],
    repo: "https://github.com/ryuken25",
  },
  {
    slug: "auth",
    name: "starter-auth-api",
    status: "side",
    line: "The auth API I start new projects from: sessions, OTP, OAuth, role guards.",
    notes: ["So I don't rebuild login from scratch every time."],
    role: "API structure and reusable backend patterns.",
    stack: ["Node.js", "REST", "JWT"],
    repo: "https://github.com/ryuken25",
  },
];

export interface Job {
  years: string;
  role: string;
  where: string;
  text: string;
  points: string[];
}

export const experience: Job[] = [
  {
    years: "2023 to now",
    role: "Freelance full-stack and automation developer",
    where: "Independent, Bali",
    text: "Web apps, scraping pipelines and internal tools for clients. I scope the work, set the price, build it, deploy it and keep it running.",
    points: [
      "Seven products running in production on Vercel, with Neon and Supabase Postgres",
      "50+ automation bots for scraping, Telegram flows and bulk processing",
      "LLM APIs for structured extraction and agent workflows. A person checks the output before it reaches a user.",
    ],
  },
  {
    years: "2025",
    role: "Full-stack developer and video editor, contract",
    where: "Mellogang Visuals, photo and video studio",
    text: "Sole developer on two builds for the same studio: the public site at mellogang.vercel.app and a separate ordering and production-tracking app.",
    points: [
      "Studio site: film and stills portfolio, Indonesian and English, light and dark themes, WhatsApp booking",
      "Ordering app: Admin, Editor and Client roles, OTP and Google sign-in, payment checks, scheduling, PDF invoices",
    ],
  },
  {
    years: "2026",
    role: "S.Kom, Information Systems",
    where: "ITB STIKOM Bali",
    text: "Finished my degree while the freelance work kept going.",
    points: [],
  },
];

export const about = [
  "I studied Information Systems at ITB STIKOM Bali and finished my S.Kom in 2026. Client work started before that, in 2023, and it has been the main thing ever since.",
  "LLM tools are part of my daily stack and they make me faster. I still design the system, read every diff, and run the deploys myself.",
  "Most of what I ship is client work that has to keep running after launch, so I don't disappear after the handover.",
];

export const stack = [
  "TypeScript",
  "Next.js",
  "React",
  "Node.js",
  "Python",
  "FastAPI",
  "PostgreSQL",
  "Prisma",
  "Playwright",
  "Tailwind",
  "PHP",
  "MySQL",
  "Vercel",
  "LLM APIs (OpenAI, Claude, Gemini)",
];

export const credentials = [
  { what: "S.Kom, Information Systems", who: "ITB STIKOM Bali", when: "2026" },
  { what: "Web Developer Certification", who: "Bisma Informatika", when: "2026, valid to 2029" },
  { what: "Project Management Associate", who: "Logical Operations", when: "2023" },
  { what: "Supply Chain Associate", who: "Logical Operations", when: "2024" },
  { what: "2nd place, OSN-K Informatics", who: "Regency round, Tabanan", when: "2020" },
];

export const contact = {
  heading: "Say hi",
  text: "I take freelance and contract work, and I'm open to full-time roles. Email is the best way to reach me.",
};
