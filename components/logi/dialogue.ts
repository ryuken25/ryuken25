// Everything Logi says. Keys are what the tour and the clips refer to, so another language is one more table.

const en = {
  hello: "Hey, I'm Logi.",
  show: "I'll show you around.",
  slow: "Try not to scroll too fast.",
  intro: "That's Wyna. I work here too. Apparently.",

  nihon1: "Japanese practice, explained in Indonesian.",
  nihon2: "N5 to N1. I got off at the first station.",

  menaut1: "Wedding invitations, but everyone gets their own link.",
  menaut2: "And yes, it knows Balinese auspicious dates.",

  planned: "Yep. Totally planned.",
  kaigo1: "Learning Japanese for caregiving?",
  kaigo2: "This one's for Indonesian learners.",
  kaigo3: "Don't ask me to read that kanji yet.",

  warkop1: "A real family warung in Bedugul.",
  warkop2: "Can we stop here? I'm hungry.",

  kodemeja1: "Scan. Order. Pay.",
  kodemeja2: "Then the kitchen gets your order.",

  nyelip1: "Three hours of video. One funny bit.",
  nyelip2: "I fell asleep in minute ten.",

  mello1: "Web development meets video production.",
  mello2: "Okay, everybody. Action!",

  more1: "He builds a lot of things.",
  more2: "I've lost count.",

  me0: "Hold on.",
  me1: "WAIT. That's me.",
  me2: "That's literally my origin story.",
  me3: "THAT'S ME.",

  exp1: "He's been busy.",
  exp2: "I need a break.",

  contact1: "Want to work with Wyna?",
  contact2: "He's pretty good at replying.",
  contact3: "I'll leave you two alone.",

  wait: "WAIT.",
  tooFast: "TOO FAST.",
  explaining: "I WAS STILL EXPLAINING.",
  fine: "I'm fine.",
  held1: "Hey! Put me down.",
  held2: "Okay, this is high.",
  held3: "Careful with the glasses.",
  intentional: "That was intentional.",
  forgot: "Forgot something?",
  back: "We're going back?",
  please: "PLEASE.",

  dimension: "She has one more dimension than me.",
} as const;

export type LineId = keyof typeof en;
export type Table = Record<LineId, string>;

/** add `id: { ... }` here for Indonesian */
export const tables: Record<string, Table> = { en };

export function line(key: string, lang = "en"): string | null {
  return (tables[lang] ?? en)[key as LineId] ?? null;
}

/** how long a line stays up, in ms */
export function readingTime(text: string) {
  return Math.min(4600, Math.max(1500, 800 + text.length * 58));
}
