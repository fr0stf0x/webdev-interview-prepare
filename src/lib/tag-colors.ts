const TOPIC_PALETTE = [
  "border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-100",
  "border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950 dark:text-cyan-100",
  "border-teal-300 bg-teal-100 text-teal-950 dark:border-teal-700 dark:bg-teal-950 dark:text-teal-100",
  "border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-100",
  "border-indigo-300 bg-indigo-100 text-indigo-950 dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-100",
  "border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-100",
  "border-fuchsia-300 bg-fuchsia-100 text-fuchsia-950 dark:border-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-100",
  "border-pink-300 bg-pink-100 text-pink-950 dark:border-pink-700 dark:bg-pink-950 dark:text-pink-100",
] as const;

const LEVEL_COLORS: Record<string, string> = {
  mid: "border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100",
  senior: "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100",
  staff: "border-rose-300 bg-rose-100 text-rose-950 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-100",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: LEVEL_COLORS.mid,
  medium: LEVEL_COLORS.senior,
  hard: "border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-100",
};

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

export type ChipTone = "neutral" | "level" | "difficulty" | "tag";

export function chipToneClass(tone: ChipTone, value: string): string {
  if (tone === "level") return LEVEL_COLORS[value] ?? TOPIC_PALETTE[hash(value) % TOPIC_PALETTE.length];
  if (tone === "difficulty") return DIFFICULTY_COLORS[value] ?? TOPIC_PALETTE[hash(value) % TOPIC_PALETTE.length];
  if (tone === "tag") return TOPIC_PALETTE[hash(value) % TOPIC_PALETTE.length];
  return "border-zinc-300 bg-white text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";
}
