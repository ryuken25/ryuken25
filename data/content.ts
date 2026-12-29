// Everything the page says lives here. Keep it plain and first person.
// House rule: no em dashes in visible copy.

export const SITE_URL = "https://wyna.dev";

export const site = {
  name: "Winayagatar Arya",
  shortName: "Winayagatar",
  fullName: "I Made Winayagatar Arya Bhanu",
  role: "Full-stack and automation developer",
  linkedin: "https://www.linkedin.com/in/winayaarya",
  place: "Tabanan, Bali",
  timeZone: "Asia/Makassar", // WITA, GMT+8
  email: "atar@wyna.dev",
  github: "https://github.com/ryuken25",
  githubHandle: "ryuken25",
  instagram: "https://instagram.com/__winatar",
  instagramHandle: "__winatar",
  // Fiverr username; the Fiverr link stays hidden everywhere while this is empty
  fiverrHandle: "",
  resume: "/resume.pdf",
  photo: "/arya.jpg",
  photoWebp: "/arya.webp",
  photoAlt: "Winayagatar in a dark suit against a blue backdrop.",
  metaTitle: "Winayagatar Arya, full-stack and automation developer",
  metaDescription:
    "I build web apps and the automation behind them from Tabanan, Bali. Menaut, Kodemeja, Kenshi Kaigo and 50+ client bots since 2023.",
} as const;

export const role = "Full-stack and automation developer in Bali. Open to remote work.";
export const intro =
  "I build web apps and the automation that runs behind them. I also edit video, which is why this site has a timeline and why you can ";
export const introLink = "change how it moves";

export const now = {
  heading: "Almost everything on this island is something I made.",
  text: "The warung is a client's website. The cat is mine. He gets a research credit on one of my animation channels. Pick anything to find out what it is.",
  doing:
    "Right now I'm working on Menaut and Kodemeja, and testing Kodemeja at the warung on this island.",
};

export type Status = "current" | "live" | "client" | "building" | "private" | "side";

export const statusLabel: Record<Status, string> = {
  current: "Current",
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
  short?: string; // a few words for the gallery list
  notes: string[];
  built?: string[];
  role: string;
  stack: string[];
  live?: string;
  repo?: string;
  shot?: string;
  // Shown as a full-width band on the page. Everything else goes in the
  // 3D gallery and its list.
  band?: { color: string; night: string; layout: "bleed-right" | "bleed-left" | "flow" | "wide"; dark?: boolean; shots: Shot[] };
}

export interface Shot {
  src: string;
  alt: string;
  w: number;
  h: number;
  caption?: string;
}

export const projects: Project[] = [
  {
    slug: "nihongoin",
    name: "Nihongoin",
    status: "live",
    line: "Japanese exam practice for JLPT and JFT-Basic, explained in Indonesian.",
    notes: [
      "More than 1,200 practice questions from N5 to N1, each with furigana, a translation and a short explanation. Listening questions have recorded voices. The home screen is a small town on a train line, and every building is one kind of practice.",
      "The mock exams keep their answer keys on the server. The timer, the answers and how many times the audio has played are all counted there, so reloading the page does not give anyone a second try.",
    ],
    role: "Product, design, build and the question checks.",
    stack: ["Next.js", "TypeScript", "Postgres", "Vercel"],
    live: "https://nihongoin.vercel.app",
    repo: "https://github.com/ryuken25/nihongoin",
    band: {
      color: "#a0d8f1",
      night: "#1d4a66",
      layout: "bleed-left",
      shots: [
        { src: "/work/nihongoin-d.webp", alt: "Nihongoin home with a train passing Mount Fuji and a street of shops, one for each lesson", w: 1600, h: 1000 },
        { src: "/work/nihongoin-m.webp", alt: "A Nihongoin vocabulary question on a phone with four answers", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "menaut",
    name: "Menaut",
    status: "current",
    line: "Digital invitations from Bali. Every guest gets a link with their own name on it.",
    notes: [
      "You pick a design, fill in the event and send it over WhatsApp. Replies get recorded without anyone keeping a spreadsheet. There is also a finder for dewasa ayu, the good days in the Balinese calendar, because that decides the date before anything else does.",
    ],
    role: "Everything, from the templates to the server.",
    stack: ["JavaScript", "Vercel Functions", "Neon Postgres", "Cloudflare R2"],
    live: "https://menaut.link",
    band: {
      color: "#f2c14e",
      night: "#6e4200",
      layout: "bleed-right",
      shots: [
        { src: "/work/menaut-d.webp", alt: "Menaut home page with a Balinese couple and the line Undangan digital dari Bali", w: 1600, h: 1000 },
        { src: "/work/menaut-m.webp", alt: "Menaut on a phone", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "kodemeja",
    name: "Kodemeja",
    status: "building",
    line: "Order from your table with a QR code. The kitchen only sees what has been paid for.",
    notes: [
      "A guest scans the table, picks from the menu and gets a four-letter code. The cashier finds the code and takes the money. Only then does the order reach the kitchen, so prank orders never get cooked. It is being tested at Warkop Mangsiko in Bedugul.",
      "The cashier can also take orders at the counter. Staff clock in with their own PIN, and the owner sees the sales and the hours on one dashboard.",
    ],
    role: "Product, interface, database and deploys.",
    stack: ["JavaScript", "Vercel Functions", "Postgres"],
    live: "https://kodemeja.id",
    band: {
      color: "#1b43c8",
      night: "#122a7a",
      dark: true,
      layout: "bleed-right",
      shots: [
        { src: "/work/kodemeja-d.webp", alt: "Kodemeja home page with the stamp logo and one order shown three times, for the guest, the cashier and the kitchen", w: 1600, h: 1000 },
        { src: "/work/kodemeja-m.webp", alt: "A cafe menu in Kodemeja on a guest's phone with two drinks in the order", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "kaigo",
    name: "Kenshi Kaigo",
    status: "live",
    line: "Exam prep for Japan's caregiver certification, for people who think in Indonesian.",
    notes: [
      "The 13 chapters are rooms in a care home, and a lamp goes on in each one you finish. Inside are 152 levels and the real exam questions from 2021 to 2026. Every question can be read in kanji, in kanji with furigana, or in Indonesian, and it can be read out loud.",
      "Browsers let furigana collide, and Safari put the readings somewhere different from Chrome. So I wrote the ruby layout myself with flexbox, and now they sit in the same place everywhere.",
    ],
    role: "Everything, including the browser testing.",
    stack: ["React", "Vite", "Neon Postgres", "Vercel Functions"],
    live: "https://kaigo.wyna.dev",
    repo: "https://github.com/ryuken25/kenshi-kaigo-e-learning",
    band: {
      color: "#b81f54",
      night: "#6d1233",
      dark: true,
      layout: "bleed-left",
      shots: [
        { src: "/work/kaigo-d.webp", alt: "Kenshi Kaigo front page with a care home whose 13 rooms are the 13 chapters", w: 1600, h: 1000 },
        { src: "/work/kaigo-m.webp", alt: "Kenshi Kaigo on a phone, the sign-in button above the care home", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "warkop",
    name: "Warkop Mangsiko",
    status: "client",
    line: "A family warung in Bedugul that smokes its own brisket and chicken.",
    notes: [
      "Menu, story and directions in Indonesian and English. Groups book a table online, the booking is saved for the family to manage, and WhatsApp opens with the code already typed.",
    ],
    role: "Design, build, admin panel and hosting.",
    stack: ["HTML and JavaScript", "Vercel Functions", "Neon Postgres"],
    live: "https://warkopmangsiko.com",
    band: {
      color: "#a8c077",
      night: "#34481d",
      layout: "bleed-right",
      shots: [
        { src: "/work/warkop-d.webp", alt: "Warkop Mangsiko page with smoked chicken and smoked brisket plates", w: 1600, h: 1000 },
        { src: "/work/warkop-m.webp", alt: "Brisket Goreng Asap on the Warkop Mangsiko mobile site", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "momentnyelip",
    name: "Moment Nyelip",
    status: "live",
    line: "A clipping service for gaming, podcast and live videos that run for hours.",
    notes: [
      "It started as my own clipping channel. Now anyone can send me a long video, and I find the funny part and cut it into a short clip.",
      "The site handles the order. A buyer picks a service, sends the form and WhatsApp opens with the details filled in. Buyers get an email when I start and when the clip is done, and a public schedule shows how busy I am.",
    ],
    role: "The editing, the site and the order system.",
    stack: ["JavaScript", "GSAP", "Vercel Functions", "Neon Postgres"],
    live: "https://momentnyelip.my.id",
    band: {
      color: "#241a12",
      night: "#1a120c",
      dark: true,
      layout: "bleed-left",
      shots: [
        { src: "/work/momentnyelip-d.webp", alt: "Moment Nyelip home page in orange with a red play triangle over a sound wave", w: 1600, h: 1000 },
        { src: "/work/momentnyelip-m.webp", alt: "Moment Nyelip on a phone", w: 640, h: 1313 },
      ],
    },
  },
  {
    slug: "mellogang",
    name: "Mellogang Visuals",
    status: "client",
    line: "The website and the ordering system for a photo and video studio in Denpasar.",
    notes: [
      "The public site shows their film and stills, one page per project. Behind it is a separate app that follows each job from booking to delivery, with payment checks, shoot scheduling and PDF invoices. Some of the VFX in their films are mine too.",
    ],
    role: "Only developer on both, from requirements to deploy.",
    stack: ["CodeIgniter 4", "PHP", "MySQL", "JavaScript"],
    live: "https://mellogang.wyna.dev/",
    repo: "https://github.com/ryuken25/mellogangvisuals",
    band: {
      color: "#ee9f8c",
      night: "#783223",
      layout: "wide",
      shots: [{ src: "/work/mellogang-d.webp", alt: "Mellogang Visuals home page with the studio logo and a temple film still", w: 1600, h: 940 }],
    },
  },
  {
    slug: "farm",
    short: "Planting simulator",
    name: "Wyna Farm",
    shot: "/work/pertanian.webp",
    status: "live",
    line: "A planting simulator for farmers in the Bali highlands.",
    notes: [
      "Pick a crop and a place, like Bedugul at 1,232 m, and it runs the season on the 16-day weather forecast, then climate averages. It tells you early when a crop won't like the altitude or the rain.",
      "13 vegetables, advice for your location, an offline Q&A, a photo check, and an AI consult that only talks about farming and runs on free models so it never burns money. The whole app is one HTML file, so it works as a guest even without the server.",
    ],
    role: "Everything.",
    stack: ["Vanilla JS", "Vercel Functions", "Neon Postgres", "OpenRouter"],
    live: "https://pertanian.wyna.dev/",
  },
  {
    slug: "questpay",
    short: "Web3 checkout",
    shot: "/work/questpay.webp",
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
    slug: "notes",
    short: "Notes on Postgres",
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
    short: "Seasonal look",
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
    short: "Queued downloads",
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
    slug: "bots",
    short: "50+ for clients",
    name: "Automation bots",
    status: "private",
    line: "50+ bots for clients. Scraping, Telegram, web flows and bulk jobs.",
    notes: [
      "Most of this is private client work, so there's nothing public to link. I'm happy to walk you through how they work on a call.",
      "Typical jobs: browser automation and scraping with Playwright, Telegram and web task flows, scheduled and bulk-processing runs.",
    ],
    role: "Design, build, debugging and handover.",
    stack: ["Python", "Node.js", "Playwright"],
  },
  {
    slug: "chord",
    short: "Song to chord chart",
    name: "Kenshi Chord",
    status: "building",
    line: "Turn a song into a chord chart a musician can play from.",
    notes: [
      "Still in progress. A FastAPI backend runs the audio through Whisper and chord-recognition models. A transcript alone isn't enough, so most of the work right now is model experiments.",
    ],
    role: "Research, backend and model integration.",
    stack: ["Python", "FastAPI", "Whisper", "ML"],
    live: "https://kenshi-chord.vercel.app",
    repo: "https://github.com/ryuken25/kenshi-chord",
  },
  {
    slug: "verse",
    short: "3D landing page",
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
    short: "My deploy dashboard",
    name: "ShipOS",
    status: "side",
    line: "My own dashboard for keeping deploys and client work in one place.",
    notes: [
      "I kept losing track of what was deployed where, between chats, terminals and separate dashboards. This puts it on one screen.",
    ],
    role: "Product structure and interface.",
    stack: ["Next.js", "Postgres"],
    repo: "https://github.com/ryuken25/kenshi-shipos",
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
      "Web apps running in production on Vercel, with Neon and Supabase Postgres.",
      "50+ automation bots for scraping, Telegram flows and bulk processing.",
      "LLM APIs for structured extraction and agent workflows. A person checks the output before it reaches a user.",
    ],
  },
  {
    years: "2025",
    role: "Full-stack developer and video editor, contract",
    where: "Mellogang Visuals, photo and video studio",
    text: "Sole developer on two builds for the same studio: the public site at mellogang.wyna.dev and a separate ordering and production-tracking app.",
    points: [
      "Studio site: film and stills portfolio, Indonesian and English, light and dark themes, WhatsApp booking.",
      "Ordering app: Admin, Editor and Client roles, OTP and Google sign-in, payment checks, scheduling, PDF invoices.",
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
  "I studied Information Systems at ITB STIKOM Bali. Client work started in 2023, before I graduated, and it has been the main thing ever since.",
  "I work with AI coding agents. I write the spec and let the agent build, then I test it, fix it and deploy it myself.",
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
  { what: "2nd place, OSN‑K Informatics", who: "Regency round, Tabanan", when: "2020" },
];

export const contact = {
  heading: "Say hi",
  text: "I take freelance and contract work, and I'm open to full-time roles. Email is the best way to reach me.",
};

export interface EditLayerData {
  id: string;
  name: string;
  handle: string;
  href: string;
  kind: string;
  text: string;
  color: string;
  start: number;
  end: number;
  keys: number[];
  // a five second cut of real episodes; keys sit on its cuts
  video?: string;
  poster?: string;
}

// Video work, shown as layers in an After Effects style timeline.
export const edits: EditLayerData[] = [
  {
    id: "sketsa",
    name: "Sketsa Logika",
    handle: "@sketsalogika",
    href: "https://www.tiktok.com/@sketsalogika",
    kind: "2D and 3D animation",
    text: "Short animated stories that mix 2D drawing with 3D, starring a character called Logi. Ben, my cat, is credited as research partner.",
    color: "#e2b93b",
    start: 0,
    end: 0.25,
    keys: [0.2, 0.4, 0.6, 0.8],
    video: "/edits/sketsa.mp4",
    poster: "/edits/sketsa.webp",
  },
  {
    id: "sengaja",
    name: "Emang Sengaja",
    handle: "@emangsengaja.animation",
    href: "https://www.tiktok.com/@emangsengaja.animation",
    kind: "3D clay animation",
    text: "Clay-style 3D animation I make with my partner. Every episode picks an everyday object and explains why it's made the way it is.",
    color: "#4cc2c4",
    start: 0.25,
    end: 0.5,
    keys: [0.2, 0.4, 0.6, 0.8],
    video: "/edits/sengaja.mp4",
    poster: "/edits/sengaja.webp",
  },
  {
    id: "mellogang-vfx",
    name: "Mellogang Visuals",
    handle: "mellogang.wyna.dev",
    href: "https://mellogang.wyna.dev/",
    kind: "VFX edits",
    text: "Some of the VFX work inside the studio's wedding, event and brand films around Bali. The site and the ordering system are mine as well.",
    color: "#9a7cf0",
    start: 0.5,
    end: 0.75,
    keys: [0.2, 0.55, 0.75],
  },
  {
    id: "nyelip",
    name: "Moment Nyelip",
    handle: "@momentnyelip",
    href: "https://www.tiktok.com/@momentnyelip",
    kind: "Clips",
    text: "My clipping channel. I find the small moments buried in long videos and cut them into short ones that stand on their own.",
    color: "#e5484d",
    start: 0.75,
    end: 1,
    keys: [0.1, 0.45, 0.8],
  },
];
