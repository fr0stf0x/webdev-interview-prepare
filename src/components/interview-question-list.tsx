"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterChipButton, FilterChipLink } from "@/components/filter-chip";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import type { InterviewQuestion, Level } from "@/lib/content/types";

const LEVELS: Level[] = ["mid", "senior", "staff"];

function selectedValues(searchParams: URLSearchParams, key: string, allowed: string[]): string[] {
  const values = searchParams
    .getAll(key)
    .flatMap((value) => value.split(","))
    .filter((value) => allowed.includes(value));
  return [...new Set(values)];
}

export function InterviewQuestionList({
  sectionSlug,
  questions,
}: {
  sectionSlug: string;
  questions: InterviewQuestion[];
}) {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const question of questions) for (const tag of question.tags) set.add(tag);
    return Array.from(set).sort();
  }, [questions]);

  const rawLevel = searchParams.get("level");
  const level = LEVELS.includes(rawLevel as Level) ? (rawLevel as Level) : null;
  const tags = selectedValues(searchParams, "tag", allTags);

  const filtered = questions.filter((question) => {
    if (level && question.level !== level) return false;
    if (tags.length > 0 && !tags.some((tag) => question.tags.includes(tag))) return false;
    return true;
  });

  const replaceFilters = (key: "level" | "tag", values: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    for (const value of values) params.append(key, value);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("level");
    params.delete("tag");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  if (questions.length === 0) {
    return <EmptyState title={t("emptyInterviewSectionTitle")} description={t("emptySectionDescription")} />;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("level")}</legend>
          <div className="flex flex-wrap gap-2">
            <FilterChipButton label={t("all")} value="all" selected={!level} onClick={() => replaceFilters("level", [])} />
            {LEVELS.map((value) => (
              <FilterChipButton
                key={value}
                label={value}
                value={value}
                tone="level"
                selected={level === value}
                onClick={() => replaceFilters("level", level === value ? [] : [value])}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("tag")}</legend>
          <div className="flex flex-wrap gap-2">
            <FilterChipButton label={t("all")} value="all" selected={tags.length === 0} onClick={() => replaceFilters("tag", [])} />
            {allTags.map((value) => (
              <FilterChipButton
                key={value}
                label={value}
                value={value}
                tone="tag"
                selected={tags.includes(value)}
                onClick={() =>
                  replaceFilters(
                    "tag",
                    tags.includes(value) ? tags.filter((tag) => tag !== value) : [...tags, value]
                  )
                }
              />
            ))}
          </div>
        </fieldset>

        <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
          <span className="text-muted-foreground">{t("resultCount", { count: filtered.length })}</span>
          {(level || tags.length > 0) && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t("clearFilters")}
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t("noInterviewResults")} description={t("fewerFiltersHint")} />
      ) : (
        <ul className="space-y-2">
          {filtered.map((question) => (
            <li key={question.id} className="rounded-lg border px-4 py-3 transition-colors hover:border-foreground/30">
              <Link
                href={`/interview/${sectionSlug}/${question.id}`}
                className="flex min-h-[44px] items-center rounded-md font-medium hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {lang === "vi" ? question.vi : question.en}
              </Link>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <FilterChipLink
                  href={`/interview/${sectionSlug}?level=${encodeURIComponent(question.level)}`}
                  label={question.level}
                  value={question.level}
                  tone="level"
                />
                {question.tags.map((tag) => (
                  <FilterChipLink
                    key={tag}
                    href={`/interview/${sectionSlug}?tag=${encodeURIComponent(tag)}`}
                    label={tag}
                    value={tag}
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
