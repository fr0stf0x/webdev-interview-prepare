import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { LocalizedText } from "@/components/localized-text";
import { LocalizedValue } from "@/components/localized-value";
import { SectionCard } from "@/components/section-card";
import { getAlgoSections } from "@/lib/content/loader";
import { getSectionCopy } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Thuật toán",
  description: "Danh mục bài luyện thuật toán theo chủ đề.",
};

export default function AlgoIndexPage() {
  const sections = getAlgoSections();
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Breadcrumbs items={[{ href: "/", labelKey: "home" }, { href: "/algo", labelKey: "algorithms" }]} />
      <h1 className="text-2xl font-bold"><LocalizedText id="algorithms" /></h1>
      {sections.length === 0 ? (
        <EmptyState title={<LocalizedText id="emptyAlgoTitle" />} description={<LocalizedText id="emptyAlgoDescription" />} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sections.map((section) => (
            <SectionCard
              key={section.slug}
              href={`/algo/${section.slug}`}
              title={<LocalizedValue vi={section.title} en={getSectionCopy("algo", section.slug, section).title} />}
              description={<LocalizedValue vi={section.description} en={getSectionCopy("algo", section.slug, section).description} />}
              count={section.questions.length}
            />
          ))}
        </div>
      )}
    </div>
  );
}
