export type LibraryChapterId = "start" | "commands" | "events" | "bridge";

export type LibraryChapter = {
  id: LibraryChapterId;
  /** Short spine label painted on the book (ASCII-friendly). */
  spine: string;
  /** Cover accent (hex). */
  color: string;
  guideHref: string;
  filename: string;
  code: string;
  /** Shelf slot used as the book's home on the wall. */
  shelfRow: number;
  /** 0–1 across the shelf bay (prefer ≥0.45 so intro copy doesn't cover hits). */
  shelfT: number;
};

export const LIBRARY_CHAPTERS: LibraryChapter[] = [
  {
    id: "start",
    spine: "Start",
    color: "#2ec4b6",
    guideHref: "/docs/start-options",
    filename: "bot.ts",
    shelfRow: 1,
    shelfT: 0.62,
    code: `import { Start } from "@draeven/core";

await Start({
  token: process.env.DISCORD_TOKEN!,
  guildId: process.env.GUILD_ID,
});`,
  },
  {
    id: "commands",
    spine: "Commands",
    color: "#4f8cff",
    guideHref: "/docs/commands",
    filename: "greet.ts",
    shelfRow: 0,
    shelfT: 0.68,
    code: `import { command, user } from "@draeven/core";

export const greet = command(
  "greet",
  "Greets someone",
  { who: user("Who?") },
  async (ctx) => {
    const person = ctx.who ?? ctx.getUser(ctx.author);
    return ctx.reply(\`Hello \${person.name}\`);
  }
);`,
  },
  {
    id: "events",
    spine: "Events",
    color: "#f0a070",
    guideHref: "/docs/events-intents",
    filename: "ready.ts",
    shelfRow: 2,
    shelfT: 0.55,
    code: `import { intentsFor } from "@draeven/core";

export const intents = intentsFor("memberJoin", "message");

export function memberJoin(member) {
  console.log(member.name);
}`,
  },
  {
    id: "bridge",
    spine: "Bridge",
    color: "#3d4a58",
    guideHref: "/docs/bridge-desk",
    filename: "desk.ts",
    shelfRow: 1,
    shelfT: 0.28,
    code: `import { Start } from "@draeven/core";

await Start({
  token: process.env.DISCORD_TOKEN!,
  dashboard: {
    mode: "embedded",
    secret: process.env.BRIDGE_SECRET!,
  },
});`,
  },
];

/** Intro (1vh) + each chapter (~3vh) for a slower open/hold/return. */
export const LIBRARY_INTRO_VH = 1;
export const LIBRARY_CHAPTER_VH = 3;

export function libraryTrackVh(chapterCount = LIBRARY_CHAPTERS.length): number {
  return LIBRARY_INTRO_VH + chapterCount * LIBRARY_CHAPTER_VH;
}

/** Overall scroll [0,1] that lands mid-open on a chapter (for click-to-jump). */
export function chapterScrollOverall(
  chapterIndex: number,
  progress = 0.88,
  chapterCount = LIBRARY_CHAPTERS.length
): number {
  const totalUnits = LIBRARY_INTRO_VH + chapterCount * LIBRARY_CHAPTER_VH;
  const units =
    LIBRARY_INTRO_VH +
    Math.min(chapterCount - 1, Math.max(0, chapterIndex)) * LIBRARY_CHAPTER_VH +
    clamp01(progress) * LIBRARY_CHAPTER_VH;
  return units / totalUnits;
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

/**
 * Map overall scroll progress [0,1] across the library track
 * into intro vs chapter index + local chapter progress [0,1].
 */
export function resolveLibraryProgress(overall: number, chapterCount = LIBRARY_CHAPTERS.length) {
  const totalUnits = LIBRARY_INTRO_VH + chapterCount * LIBRARY_CHAPTER_VH;
  const units = Math.min(1, Math.max(0, overall)) * totalUnits;

  if (units <= LIBRARY_INTRO_VH) {
    return {
      phase: "intro" as const,
      chapterIndex: -1,
      chapterProgress: 0,
      introProgress: units / LIBRARY_INTRO_VH,
    };
  }

  const afterIntro = units - LIBRARY_INTRO_VH;
  const rawIndex = Math.floor(afterIntro / LIBRARY_CHAPTER_VH);
  const chapterIndex = Math.min(chapterCount - 1, Math.max(0, rawIndex));
  const chapterProgress = Math.min(
    1,
    Math.max(0, (afterIntro - chapterIndex * LIBRARY_CHAPTER_VH) / LIBRARY_CHAPTER_VH)
  );

  return {
    phase: "chapter" as const,
    chapterIndex,
    chapterProgress,
    introProgress: 1,
  };
}
