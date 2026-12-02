"use client";

import { useLanguage } from "@/components/providers/language-provider";

export function LocalizedValue({ vi, en }: { vi: string; en?: string }) {
  const { lang } = useLanguage();
  return lang === "en" && en ? en : vi;
}
