import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LocalizedValue } from "@/components/localized-value";
import { InterviewQuestionList } from "@/components/interview-question-list";
import { getInterviewSection } from "@/lib/content/loader";
import { INTERVIEW_SECTIONS } from "@/lib/content/registry";
import type { InterviewQuestion } from "@/lib/content/types";
import { getSectionCopy } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return INTERVIEW_SECTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const section = getInterviewSection(slug);
  if (!section) return {};
  return { title: section.title, description: section.description };
}

export default async function InterviewSectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const section = getInterviewSection(slug);
  if (!section) notFound();
  const sectionEn = getSectionCopy("interview", section.slug, section);

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Breadcrumbs items={[{ href: "/", labelKey: "home" }, { href: "/interview", labelKey: "interviewQuestions" }]} />
      <div className="space-y-1">
        <h1 className="text-xl font-bold sm:text-2xl"><LocalizedValue vi={section.title} en={sectionEn.title} /></h1>
        <p className="text-sm text-muted-foreground"><LocalizedValue vi={section.description} en={sectionEn.description} /></p>
      </div>
      <Suspense fallback={<div className="min-h-24 rounded-xl border bg-muted/20" />}>
        <InterviewQuestionList sectionSlug={section.slug} questions={section.questions as InterviewQuestion[]} />
      </Suspense>
    </div>
  );
}
