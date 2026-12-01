"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterChipButton, FilterChipLink } from "@/components/filter-chip";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import type { AlgoQuestion, Difficulty } from "@/lib/content/types";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

function selectedValues(searchParams: URLSearchParams, key: string, allowed: string[]): string[] {
  const values = searchParams
    .getAll(key)
    .flatMap((value) => value.split(","))
    .filter((value) => allowed.includes(value));
  return [...new Set(values)];
}

export function AlgoQuestionList({
  sectionSlug,
  questions,
}: {
  sectionSlug: string;
  questions: AlgoQuestion[];
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const allPatterns = useMemo(() => {
    const set = new Set<string>();
    for (const question of questions) set.add(question.pattern);
    return Array.from(set).sort();
  }, [questions]);

  const rawDifficulty = searchParams.get("difficulty");
  const difficulty = DIFFICULTIES.includes(rawDifficulty as Difficulty) ? (rawDifficulty as Difficulty) : null;
  const patterns = selectedValues(searchParams, "pattern", allPatterns);

  const filtered = questions.filter((question) => {
    if (difficulty && question.difficulty !== difficulty) return false;
    if (patterns.length > 0 && !patterns.includes(question.pattern)) return false;
    return true;
  });

  const replaceFilters = (key: "difficulty" | "pattern", values: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    for (const value of values) params.append(key, value);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("difficulty");
    params.delete("pattern");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  if (questions.length === 0) {
    return <EmptyState title={t("emptyAlgoSectionTitle")} description={t("emptySectionDescription")} />;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("difficulty")}</legend>
          <div className="flex flex-wrap gap-2">
            <FilterChipButton label={t("all")} value="all" selected={!difficulty} onClick={() => replaceFilters("difficulty", [])} />
            {DIFFICULTIES.map((value) => (
              <FilterChipButton
                key={value}
                label={value}
                value={value}
                tone="difficulty"
                selected={difficulty === value}
                onClick={() => replaceFilters("difficulty", difficulty === value ? [] : [value])}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("pattern")}</legend>
          <div className="flex flex-wrap gap-2">
            <FilterChipButton label={t("all")} value="all" selected={patterns.length === 0} onClick={() => replaceFilters("pattern", [])} />
            {allPatterns.map((value) => (
              <FilterChipButton
                key={value}
                label={value}
                value={value}
                tone="tag"
                selected={patterns.includes(value)}
                onClick={() =>
                  replaceFilters(
                    "pattern",
                    patterns.includes(value) ? patterns.filter((pattern) => pattern !== value) : [...patterns, value]
                  )
                }
              />
            ))}
          </div>
        </fieldset>

        <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
          <span className="text-muted-foreground">{t("resultCount", { count: filtered.length })}</span>
          {(difficulty || patterns.length > 0) && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t("clearFilters")}
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t("noAlgoResults")} description={t("fewerFiltersHint")} />
      ) : (
        <ul className="space-y-2">
          {filtered.map((question) => (
            <li key={question.id} className="rounded-lg border px-4 py-3 transition-colors hover:border-foreground/30">
              <Link
                href={`/algo/${sectionSlug}/${question.id}`}
                className="flex min-h-[44px] items-center rounded-md font-medium hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {question.title}
              </Link>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <FilterChipLink
                  href={`/algo/${sectionSlug}?difficulty=${encodeURIComponent(question.difficulty)}`}
                  label={question.difficulty}
                  value={question.difficulty}
                  tone="difficulty"
                />
                <FilterChipLink
                  href={`/algo/${sectionSlug}?pattern=${encodeURIComponent(question.pattern)}`}
                  label={question.pattern}
                  value={question.pattern}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
