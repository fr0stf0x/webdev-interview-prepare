"use client";

import { useLanguage } from "@/components/providers/language-provider";

export function InterviewAnswer({
  answerVi,
  answerEn,
}: {
  answerVi: React.ReactNode;
  answerEn?: React.ReactNode;
}) {
  const { lang, t } = useLanguage();
  const hasEnglish = Boolean(answerEn);
  const answer = lang === "en" && hasEnglish ? answerEn : answerVi;

  return (
    <section id="answer" className="scroll-mt-20 space-y-5">
      {lang === "en" && !hasEnglish && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          {t("answerFallback")}
        </p>
      )}
      <div className="space-y-2">
        <h2 className="text-base font-semibold">{t("detailedAnswer")}</h2>
        {answer}
      </div>
    </section>
  );
}
