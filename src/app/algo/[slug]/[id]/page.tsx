import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerReveal } from "@/components/answer-reveal";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CodeBlock } from "@/components/code-block";
import { FilterChipLink } from "@/components/filter-chip";
import { HintsProgressive } from "@/components/hints-progressive";
import { AlgoFallbackBanner } from "@/components/algo-fallback-banner";
import { LocalizedText } from "@/components/localized-text";
import { LocalizedValue } from "@/components/localized-value";
import { ShareButton } from "@/components/share-button";
import { SwipeNav } from "@/components/swipe-nav";
import { getAdjacentQuestions, getAlgoQuestion, getAlgoSection, getAlgoSections } from "@/lib/content/loader";
import { getSectionCopy } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAlgoSections().flatMap((section) =>
    section.questions.map((q) => ({ slug: section.slug, id: q.id }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const question = getAlgoQuestion(slug, id);
  if (!question) return {};
  return { title: question.title, description: question.summary };
}

export default async function AlgoQuestionPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const section = getAlgoSection(slug);
  const question = getAlgoQuestion(slug, id);
  if (!section || !question) notFound();
  const sectionEn = getSectionCopy("algo", section.slug, section);

  const { prev, next } = getAdjacentQuestions("algo", slug, id);
  const prevUrl = prev ? `/algo/${slug}/${prev.id}` : null;
  const nextUrl = next ? `/algo/${slug}/${next.id}` : null;
  const url = `/algo/${slug}/${id}`;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <Breadcrumbs
        items={[
          { href: "/", labelKey: "home" },
          { href: "/algo", labelKey: "algorithms" },
          { href: `/algo/${slug}`, label: section.title, labelEn: sectionEn.title },
        ]}
      />
      <SwipeNav prevUrl={prevUrl} nextUrl={nextUrl}>
        <div className="space-y-4">
          <h1 className="text-xl font-bold sm:text-2xl">{question.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChipLink
              href={`/algo/${slug}?difficulty=${encodeURIComponent(question.difficulty)}`}
              label={question.difficulty}
              value={question.difficulty}
              tone="difficulty"
            />
            <FilterChipLink
              href={`/algo/${slug}?pattern=${encodeURIComponent(question.pattern)}`}
              label={question.pattern}
              value={question.pattern}
            />
            {question.leetcode && (
              <a
                href={question.leetcode}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground underline sm:min-h-0"
              >
                LeetCode
              </a>
            )}
            <ShareButton title={question.title} url={url} />
          </div>

          <AlgoFallbackBanner
            missing={!question.summaryEn || !question.hintsEn || !question.tradeoffsEn}
          />

          <p className="text-sm leading-relaxed">
            <LocalizedValue vi={question.summary} en={question.summaryEn} />
          </p>

          <div>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground"><LocalizedText id="hint" /></h2>
            <HintsProgressive hints={question.hints} hintsEn={question.hintsEn} />
          </div>

          <AnswerReveal>
            <div className="space-y-4">
              <CodeBlock code={question.solutionCode} lang={question.solutionLang} />
              <p className="text-sm">
                <span className="font-semibold"><LocalizedText id="complexity" />: </span>
                {question.complexity}
              </p>
              <p className="text-sm">
                <span className="font-semibold"><LocalizedText id="tradeoffs" />: </span>
                <LocalizedValue vi={question.tradeoffs} en={question.tradeoffsEn} />
              </p>
            </div>
          </AnswerReveal>
        </div>
      </SwipeNav>
    </div>
  );
}
