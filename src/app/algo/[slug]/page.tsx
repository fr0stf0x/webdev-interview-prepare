import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LocalizedValue } from "@/components/localized-value";
import { AlgoQuestionList } from "@/components/algo-question-list";
import { getAlgoSection, getAlgoSections } from "@/lib/content/loader";
import type { AlgoQuestion } from "@/lib/content/types";
import { getSectionCopy } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAlgoSections().map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const section = getAlgoSection(slug);
  if (!section) return {};
  return { title: section.title, description: section.description };
}

export default async function AlgoSectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const section = getAlgoSection(slug);
  if (!section) notFound();
  const sectionEn = getSectionCopy("algo", section.slug, section);

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Breadcrumbs items={[{ href: "/", labelKey: "home" }, { href: "/algo", labelKey: "algorithms" }]} />
      <div className="space-y-1">
        <h1 className="text-xl font-bold sm:text-2xl"><LocalizedValue vi={section.title} en={sectionEn.title} /></h1>
        <p className="text-sm text-muted-foreground"><LocalizedValue vi={section.description} en={sectionEn.description} /></p>
      </div>
      <Suspense fallback={<div className="min-h-24 rounded-xl border bg-muted/20" />}>
        <AlgoQuestionList sectionSlug={section.slug} questions={section.questions as AlgoQuestion[]} />
      </Suspense>
    </div>
  );
}
