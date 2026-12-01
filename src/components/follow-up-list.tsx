"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { ShareButton } from "@/components/share-button";
import { Button } from "@/components/ui/button";

interface FollowUpView {
  id: string;
  vi: string;
  en: string;
  answerVi?: React.ReactNode;
  answerEn?: React.ReactNode;
}

export function FollowUpList({ followUps, baseUrl }: { followUps: FollowUpView[]; baseUrl: string }) {
  const { lang, t } = useLanguage();
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.slice(1);
      if (!followUps.some((followUp) => followUp.id === id)) return;
      setOpenIds((current) => new Set(current).add(id));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [followUps]);

  if (followUps.length === 0) return null;

  return (
    <section className="space-y-3 border-t pt-5">
      <h2 className="text-base font-semibold">{t("followUpCount", { count: followUps.length })}</h2>
      <div className="space-y-3">
        {followUps.map((followUp) => {
          const isOpen = openIds.has(followUp.id);
          const hasAnyAnswer = Boolean(followUp.answerVi || followUp.answerEn);
          const showEnglish = lang === "en" && Boolean(followUp.answerEn);
          const answer = showEnglish ? followUp.answerEn : followUp.answerVi;

          return (
            <article id={followUp.id} key={followUp.id} className="scroll-mt-20 space-y-3 rounded-xl border p-4">
              <h3 className="font-medium">{lang === "vi" ? followUp.vi : followUp.en}</h3>
              <div className="flex flex-wrap items-center gap-2">
                {hasAnyAnswer ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenIds((current) => {
                        const next = new Set(current);
                        if (next.has(followUp.id)) next.delete(followUp.id);
                        else next.add(followUp.id);
                        return next;
                      })
                    }
                  >
                    {isOpen ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {isOpen ? t("hideFollowUpAnswer") : t("showFollowUpAnswer")}
                  </Button>
                ) : (
                  <span className="text-sm text-muted-foreground">{t("followUpAnswerMissing")}</span>
                )}
                <ShareButton title={lang === "vi" ? followUp.vi : followUp.en} url={`${baseUrl}#${followUp.id}`} />
              </div>
              {isOpen && answer && (
                <div className="space-y-2 border-t pt-3">
                  {lang === "en" && !followUp.answerEn && (
                    <p className="text-sm text-amber-700 dark:text-amber-300">{t("answerFallback")}</p>
                  )}
                  {answer}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
