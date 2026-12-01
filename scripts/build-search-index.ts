import fs from "node:fs";
import path from "node:path";
import { getAllQuestionsFlat } from "../src/lib/content/loader";
import { getSectionCopy } from "../src/lib/i18n";

interface SearchDoc {
  id: string;
  kind: "interview" | "algo";
  url: string;
  sectionTitleVi: string;
  sectionTitleEn: string;
  titleVi: string;
  titleEn: string;
  snippetVi: string;
  snippetEn: string;
  tags: string[];
  level: string;
}

const docs = getAllQuestionsFlat().flatMap<SearchDoc>((question): SearchDoc[] => {
  const sectionTitleEn = getSectionCopy(question.kind, question.sectionSlug, {
    title: question.sectionTitle,
    description: "",
  }).title;
  if (question.kind === "algo") {
    return [{
      id: question.id,
      kind: question.kind,
      url: `/algo/${question.sectionSlug}/${question.id}`,
      sectionTitleVi: question.sectionTitle,
      sectionTitleEn,
      titleVi: question.title,
      titleEn: question.title,
      snippetVi: question.summary,
      snippetEn: question.summary,
      tags: [question.pattern],
      level: question.difficulty,
    }];
  }

  const baseUrl = `/interview/${question.sectionSlug}/${question.id}`;
  const main = {
    id: question.id,
    kind: question.kind,
    url: baseUrl,
    sectionTitleVi: question.sectionTitle,
    sectionTitleEn,
    titleVi: question.vi,
    titleEn: question.en,
    snippetVi: question.answerVi,
    snippetEn: question.answerEn ?? "",
    tags: question.tags,
    level: question.level,
  };
  const followUps = question.followUps.map((followUp) => ({
    id: `${question.id}-${followUp.id}`,
    kind: question.kind,
    url: `${baseUrl}#${followUp.id}`,
    sectionTitleVi: question.sectionTitle,
    sectionTitleEn,
    titleVi: followUp.vi,
    titleEn: followUp.en,
    snippetVi: followUp.answerVi ?? "",
    snippetEn: followUp.answerEn ?? "",
    tags: question.tags,
    level: question.level,
  }));
  return [main, ...followUps];
});

const outPath = path.join(process.cwd(), "public", "search-index.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(docs), "utf-8");
console.log(`[build-search-index] đã ghi ${docs.length} mục vào ${path.relative(process.cwd(), outPath)}`);
