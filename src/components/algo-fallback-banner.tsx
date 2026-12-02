"use client";

import { useLanguage } from "@/components/providers/language-provider";

export function AlgoFallbackBanner({ missing }: { missing: boolean }) {
  const { lang, t } = useLanguage();
  if (lang !== "en" || !missing) return null;

  return (
    <p
      role="status"
      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
    >
      {t("answerFallback")}
    </p>
  );
}
