import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerReveal } from "@/components/answer-reveal";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FilterChipLink } from "@/components/filter-chip";
import { FollowUpList } from "@/components/follow-up-list";
import { InterviewAnswer } from "@/components/interview-answer";
import { MarkdownContent } from "@/components/markdown-content";
import { QuestionStem } from "@/components/question-stem";
import { ShareButton } from "@/components/share-button";
import { SwipeNav } from "@/components/swipe-nav";
import {
  getAdjacentQuestions,
  getInterviewQuestion,
  getInterviewSection,
  getInterviewSections,
} from "@/lib/content/loader";
import { getSectionCopy } from "@/lib/i18n";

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
  const sectionEn = getSectionCopy("interview", section.slug, section);

  const { prev, next } = getAdjacentQuestions("interview", slug, id);
  const prevUrl = prev ? `/interview/${slug}/${prev.id}` : null;
  const nextUrl = next ? `/interview/${slug}/${next.id}` : null;
  const url = `/interview/${slug}/${id}`;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <Breadcrumbs
        items={[
          { href: "/", labelKey: "home" },
          { href: "/interview", labelKey: "interviewQuestions" },
          { href: `/interview/${slug}`, label: section.title, labelEn: sectionEn.title },
        ]}
      />
      <SwipeNav prevUrl={prevUrl} nextUrl={nextUrl}>
        <div className="space-y-4">
          <QuestionStem vi={question.vi} en={question.en} />
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChipLink
              href={`/interview/${slug}?level=${encodeURIComponent(question.level)}`}
              label={question.level}
              value={question.level}
              tone="level"
            />
            {question.tags.map((tag) => (
              <FilterChipLink
                key={tag}
                href={`/interview/${slug}?tag=${encodeURIComponent(tag)}`}
                label={tag}
                value={tag}
              />
            ))}
            <ShareButton title={question.vi} url={url} />
          </div>
          <AnswerReveal>
            <div className="space-y-5">
              <InterviewAnswer
                answerVi={<MarkdownContent markdown={question.answerVi} />}
                answerEn={question.answerEn ? <MarkdownContent markdown={question.answerEn} /> : undefined}
              />
              <FollowUpList
                baseUrl={url}
                followUps={question.followUps.map((followUp) => ({
                  id: followUp.id,
                  vi: followUp.vi,
                  en: followUp.en,
                  answerVi: followUp.answerVi ? <MarkdownContent markdown={followUp.answerVi} /> : undefined,
                  answerEn: followUp.answerEn ? <MarkdownContent markdown={followUp.answerEn} /> : undefined,
                }))}
              />
            </div>
          </AnswerReveal>
        </div>
      </SwipeNav>
    </div>
  );
}
