"use client";

import Link from "next/link";
import { cn } from "cn";
import { chipToneClass, type ChipTone } from "@/lib/tag-colors";

const baseClass =
  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function FilterChipButton({
  label,
  value,
  tone = "neutral",
  selected,
  onClick,
}: {
  label: string;
  value: string;
  tone?: ChipTone;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        baseClass,
        chipToneClass(tone, value),
        selected ? "ring-2 ring-foreground/70 ring-offset-2 ring-offset-background" : "opacity-75 hover:opacity-100"
      )}
    >
      {label}
    </button>
  );
}

export function FilterChipLink({
  href,
  label,
  value,
  tone = "tag",
}: {
  href: string;
  label: string;
  value: string;
  tone?: ChipTone;
}) {
  return (
    <Link href={href} className={cn(baseClass, chipToneClass(tone, value), "hover:brightness-95 dark:hover:brightness-110")}>
      {label}
    </Link>
  );
}
