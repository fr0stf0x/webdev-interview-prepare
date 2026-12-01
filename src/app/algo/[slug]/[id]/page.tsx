import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerReveal } from "@/components/answer-reveal";
import { CodeBlock } from "@/components/code-block";
import { HintsProgressive } from "@/components/hints-progressive";
import { ShareButton } from "@/components/share-button";
import { SwipeNav } from "@/components/swipe-nav";
import { Badge } from "@/components/ui/badge";
import { getAdjacentQuestions, getAlgoQuestion, getAlgoSection, getAlgoSections } from "@/lib/content/loader";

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

  const { prev, next } = getAdjacentQuestions("algo", slug, id);
  const prevUrl = prev ? `/algo/${slug}/${prev.id}` : null;
  const nextUrl = next ? `/algo/${slug}/${next.id}` : null;
  const url = `/algo/${slug}/${id}`;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <Link
        href={`/algo/${slug}`}
        className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground hover:underline sm:min-h-0"
      >
        ← {section.title}
      </Link>
      <SwipeNav prevUrl={prevUrl} nextUrl={nextUrl}>
        <div className="space-y-4">
          <h1 className="text-xl font-bold sm:text-2xl">{question.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{question.difficulty}</Badge>
            <Badge variant="outline">{question.pattern}</Badge>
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

          <p className="text-sm leading-relaxed">{question.summary}</p>

          <div>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Gợi ý</h2>
            <HintsProgressive hints={question.hints} />
          </div>

          <AnswerReveal>
            <div className="space-y-4">
              <CodeBlock code={question.solutionCode} lang={question.solutionLang} />
              <p className="text-sm">
                <span className="font-semibold">Độ phức tạp: </span>
                {question.complexity}
              </p>
              <p className="text-sm">
                <span className="font-semibold">Trade-off &amp; edge case: </span>
                {question.tradeoffs}
              </p>
            </div>
          </AnswerReveal>
        </div>
      </SwipeNav>
    </div>
  );
}
