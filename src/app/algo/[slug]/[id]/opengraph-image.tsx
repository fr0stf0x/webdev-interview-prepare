import { ImageResponse } from "next/og";
import { getAlgoQuestion, getAlgoSection, getAlgoSections } from "@/lib/content/loader";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAlgoSections().flatMap((section) =>
    section.questions.map((q) => ({ slug: section.slug, id: q.id }))
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const section = getAlgoSection(slug);
  const question = getAlgoQuestion(slug, id);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0a0a0a",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa", marginBottom: 20 }}>
          {section?.title ?? "Thuật toán"} · {question?.difficulty ?? ""}
        </div>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 700, lineHeight: 1.25 }}>
          {question?.title ?? "Bài thuật toán"}
        </div>
      </div>
    ),
    size
  );
}
