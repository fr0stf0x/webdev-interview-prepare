import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InterviewQuestionList } from "@/components/interview-question-list";
import { getInterviewSection } from "@/lib/content/loader";
import { INTERVIEW_SECTIONS } from "@/lib/content/registry";
import type { InterviewQuestion } from "@/lib/content/types";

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

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold sm:text-2xl">{section.title}</h1>
        <p className="text-sm text-muted-foreground">{section.description}</p>
      </div>
      <InterviewQuestionList sectionSlug={section.slug} questions={section.questions as InterviewQuestion[]} />
    </div>
  );
}
