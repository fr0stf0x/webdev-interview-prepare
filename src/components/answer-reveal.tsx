"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";

export function AnswerReveal({ children }: { children: React.ReactNode }) {
  const [revealed, setRevealed] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const revealFromHash = () => {
      if (window.location.hash === "#answer" || window.location.hash.startsWith("#fu-")) {
        setRevealed(true);
      }
    };
    revealFromHash();
    window.addEventListener("hashchange", revealFromHash);
    return () => window.removeEventListener("hashchange", revealFromHash);
  }, []);

  if (!revealed) {
    return (
      <Button onClick={() => setRevealed(true)} className="gap-2">
        <Eye className="size-4" />
        {t("showAnswer")}
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      {children}
      <Button variant="ghost" size="sm" onClick={() => setRevealed(false)} className="gap-2 text-muted-foreground">
        <EyeOff className="size-4" />
        {t("hideAnswer")}
      </Button>
    </div>
  );
}
