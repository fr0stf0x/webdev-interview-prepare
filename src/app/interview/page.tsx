import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LocalizedText } from "@/components/localized-text";
import { LocalizedValue } from "@/components/localized-value";
import { SectionCard } from "@/components/section-card";
import { getInterviewSections } from "@/lib/content/loader";
import { getSectionCopy } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Câu hỏi phỏng vấn",
  description: "Danh mục câu hỏi phỏng vấn theo chủ đề.",
};

export default function InterviewIndexPage() {
  const sections = getInterviewSections();
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Breadcrumbs items={[{ href: "/", labelKey: "home" }, { href: "/interview", labelKey: "interviewQuestions" }]} />
      <h1 className="text-2xl font-bold"><LocalizedText id="interviewQuestions" /></h1>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {sections.map((section) => (
          <SectionCard
            key={section.slug}
            href={`/interview/${section.slug}`}
            title={<LocalizedValue vi={section.title} en={getSectionCopy("interview", section.slug, section).title} />}
            description={<LocalizedValue vi={section.description} en={getSectionCopy("interview", section.slug, section).description} />}
            count={section.questions.length}
          />
        ))}
      </div>
    </div>
  );
}
