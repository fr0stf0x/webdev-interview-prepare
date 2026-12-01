"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  const { lang, toggle } = useLanguage();

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label="Chuyển ngôn ngữ câu hỏi VI/EN"
      onClick={toggle}
      className="font-mono"
    >
      {lang === "vi" ? "VI" : "EN"}
    </Button>
  );
}
