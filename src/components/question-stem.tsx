"use client";

import { useLanguage } from "@/components/providers/language-provider";

export function QuestionStem({ vi, en }: { vi: string; en: string }) {
  const { lang } = useLanguage();
  return <h1 className="text-xl font-bold sm:text-2xl">{lang === "vi" ? vi : en}</h1>;
}
