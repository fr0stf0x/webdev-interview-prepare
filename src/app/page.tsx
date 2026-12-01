import { getAlgoSections, getInterviewSections } from "@/lib/content/loader";
import { SectionCard } from "@/components/section-card";
import { EmptyState } from "@/components/empty-state";
import { SITE_DESCRIPTION } from "@/lib/site-config";

export default function HomePage() {
  const interviewSections = getInterviewSections();
  const algoSections = getAlgoSections();

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Ôn tập phỏng vấn &amp; thuật toán</h1>
        <p className="text-sm text-muted-foreground sm:text-base">{SITE_DESCRIPTION}</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Câu hỏi phỏng vấn</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {interviewSections.map((section) => (
            <SectionCard
              key={section.slug}
              href={`/interview/${section.slug}`}
              title={section.title}
              description={section.description}
              count={section.questions.length}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Thuật toán</h2>
        {algoSections.length === 0 ? (
          <EmptyState
            title="Chưa có bài thuật toán nào"
            description="Nội dung đang được chuẩn hoá, quay lại sau."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {algoSections.map((section) => (
              <SectionCard
                key={section.slug}
                href={`/algo/${section.slug}`}
                title={section.title}
                description={section.description}
                count={section.questions.length}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
