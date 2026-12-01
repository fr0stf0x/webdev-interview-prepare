import Link from "next/link";
import { getAlgoSections, getInterviewSections } from "@/lib/content/loader";
import { SectionCard } from "@/components/section-card";
import { EmptyState } from "@/components/empty-state";
import { LocalizedText } from "@/components/localized-text";
import { LocalizedValue } from "@/components/localized-value";
import { getSectionCopy } from "@/lib/i18n";

export default function HomePage() {
  const interviewSections = getInterviewSections();
  const algoSections = getAlgoSections();

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl"><LocalizedText id="homeTitle" /></h1>
        <p className="text-sm text-muted-foreground sm:text-base"><LocalizedText id="siteDescription" /></p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          <Link href="/interview" className="inline-flex min-h-[44px] items-center rounded-md hover:underline sm:min-h-0">
            <LocalizedText id="interviewQuestions" />
          </Link>
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {interviewSections.map((section) => (
            <SectionCard
              key={section.slug}
              href={`/interview/${section.slug}`}
              title={<LocalizedValue vi={section.title} en={getSectionCopy("interview", section.slug, section).title} />}
              description={<LocalizedValue vi={section.description} en={getSectionCopy("interview", section.slug, section).description} />}
              count={section.questions.length}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          <Link href="/algo" className="inline-flex min-h-[44px] items-center rounded-md hover:underline sm:min-h-0">
            <LocalizedText id="algorithms" />
          </Link>
        </h2>
        {algoSections.length === 0 ? (
          <EmptyState
            title={<LocalizedText id="emptyAlgoTitle" />}
            description={<LocalizedText id="emptyAlgoDescription" />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {algoSections.map((section) => (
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
      </section>
    </div>
  );
}
