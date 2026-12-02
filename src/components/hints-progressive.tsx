"use client";

import { Lightbulb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";

export function HintsProgressive({ hints, hintsEn }: { hints: string[]; hintsEn?: string[] }) {
  const [shown, setShown] = useState(0);
  const { lang, t } = useLanguage();
  const visible = lang === "en" && hintsEn ? hintsEn : hints;

  return (
    <div className="space-y-2">
      {visible.slice(0, shown).map((hint, i) => (
        <div key={i} className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          <span className="font-medium text-muted-foreground">{t("hint")} {i + 1}: </span>
          {hint}
        </div>
      ))}
      {shown < hints.length && (
        <Button variant="outline" size="sm" className="gap-2" onClick={() => setShown((s) => s + 1)}>
          <Lightbulb className="size-4" />
          {t("showHint", { current: shown + 1, total: hints.length })}
        </Button>
      )}
    </div>
  );
}
