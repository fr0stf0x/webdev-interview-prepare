import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerReveal } from "@/components/answer-reveal";
import { MarkdownContent } from "@/components/markdown-content";
import { QuestionStem } from "@/components/question-stem";
import { ShareButton } from "@/components/share-button";
import { SwipeNav } from "@/components/swipe-nav";
import { Badge } from "@/components/ui/badge";
import {
  getAdjacentQuestions,
  getInterviewQuestion,
  getInterviewSection,
  getInterviewSections,
} from "@/lib/content/loader";

export const dynamicParams = false;

export function generateStaticParams() {
  return getInterviewSections().flatMap((section) =>
    section.questions.map((q) => ({ slug: section.slug, id: q.id }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const question = getInterviewQuestion(slug, id);
  if (!question) return {};
  return { title: question.vi, description: question.en };
}

export default async function InterviewQuestionPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const section = getInterviewSection(slug);
  const question = getInterviewQuestion(slug, id);
  if (!section || !question) notFound();

  const { prev, next } = getAdjacentQuestions("interview", slug, id);
  const prevUrl = prev ? `/interview/${slug}/${prev.id}` : null;
  const nextUrl = next ? `/interview/${slug}/${next.id}` : null;
  const url = `/interview/${slug}/${id}`;

  const answerMarkdown = question.followUp
    ? `${question.answerVi}\n\n**Câu hỏi follow-up thường gặp:** ${question.followUp}`
    : question.answerVi;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <Link
        href={`/interview/${slug}`}
        className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground hover:underline sm:min-h-0"
      >
        ← {section.title}
      </Link>
      <SwipeNav prevUrl={prevUrl} nextUrl={nextUrl}>
        <div className="space-y-4">
          <QuestionStem vi={question.vi} en={question.en} />
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{question.level}</Badge>
            {question.tags.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
            <ShareButton title={question.vi} url={url} />
          </div>
          <AnswerReveal>
            <MarkdownContent markdown={answerMarkdown} />
          </AnswerReveal>
        </div>
      </SwipeNav>
    </div>
  );
}
