// What each object on the island opens. Keep copy plain, no em dashes.

export type SpotId = "farm" | "warkop" | "camera" | "clay" | "cat" | "phone" | "books" | "mail";

export interface WorldSpot {
  id: SpotId;
  object: string; // what you see on the island
  name: string;
  kind: string;
  text: string;
  link?: { label: string; href: string };
  jump?: { label: string; href: string };
}

export const worldSpots: WorldSpot[] = [
  {
    id: "warkop",
    object: "The warung",
    name: "Warkop Mangsiko",
    kind: "Current project",
    text: "Website for a small family warung in Candikuning, Bedugul that smokes its own beef brisket and chicken. Menu, story, opening hours, Indonesian and English, and booking that lands straight in their WhatsApp.",
    link: { label: "warkopmangsiko.vercel.app", href: "https://warkopmangsiko.vercel.app/" },
    jump: { label: "See it in Right now", href: "#now" },
  },
  {
    id: "farm",
    object: "The rice terraces",
    name: "Wyna Farm",
    kind: "Current project",
    text: "A planting simulator for farmers in the Bali highlands. Pick a crop and a place, like Bedugul at 1,232 m, and it runs the season on a 16-day weather forecast, then climate averages, and warns you about what will go wrong.",
    link: { label: "pertanian.wyna.dev", href: "https://pertanian.wyna.dev/" },
    jump: { label: "See it in Right now", href: "#now" },
  },
  {
    id: "camera",
    object: "The camera",
    name: "Mellogang Visuals",
    kind: "Client work, plus VFX",
    text: "Website and ordering system for a photo and video studio in Denpasar. Some of the VFX edits in their films are mine too.",
    link: { label: "mellogang.wyna.dev", href: "https://mellogang.wyna.dev/" },
    jump: { label: "See the edit timeline", href: "#edits" },
  },
  {
    id: "clay",
    object: "The clay guy",
    name: "Emang Sengaja",
    kind: "TikTok, 3D clay animation",
    text: "Clay-style 3D animation I make with my partner. Each episode asks why an everyday object is made the way it is.",
    link: { label: "@emangsengaja.animation", href: "https://www.tiktok.com/@emangsengaja.animation" },
    jump: { label: "See the edit timeline", href: "#edits" },
  },
  {
    id: "cat",
    object: "Ben and the easel",
    name: "Sketsa Logika",
    kind: "TikTok, 2D and 3D animation",
    text: "Short animations that mix 2D and 3D, starring a character called Logi. Ben the cat is credited as research partner. That's him.",
    link: { label: "@sketsalogika", href: "https://www.tiktok.com/@sketsalogika" },
    jump: { label: "See the edit timeline", href: "#edits" },
  },
  {
    id: "phone",
    object: "The phone on a ring light",
    name: "Moment Nyelip",
    kind: "TikTok, clips",
    text: "My clipping channel. I find the small moments buried in long videos and cut them into short ones. Still early.",
    link: { label: "@momentnyelip", href: "https://www.tiktok.com/@momentnyelip" },
    jump: { label: "See the edit timeline", href: "#edits" },
  },
  {
    id: "books",
    object: "The books and lantern",
    name: "Kenshi Kaigo",
    kind: "Live",
    text: "Exam prep for Japan's caregiver certification (介護福祉士), readable in kanji, kanji with furigana, or Indonesian. 13 sections, 152 levels.",
    link: { label: "kaigo.wyna.dev", href: "https://kaigo.wyna.dev" },
    jump: { label: "See all work", href: "#work" },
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
