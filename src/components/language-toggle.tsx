"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  const { lang, toggle, t } = useLanguage();

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={t("languageToggle")}
      onClick={toggle}
      className="gap-1.5 px-2 font-mono"
    >
      <span className={lang === "vi" ? "font-bold text-foreground" : "text-muted-foreground"}>VI</span>
      <span aria-hidden="true" className="text-border">|</span>
      <span className={lang === "en" ? "font-bold text-foreground" : "text-muted-foreground"}>EN</span>
    </Button>
  );
}
