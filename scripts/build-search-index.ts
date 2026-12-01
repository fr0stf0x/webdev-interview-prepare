import fs from "node:fs";
import path from "node:path";
import { getAllQuestionsFlat } from "../src/lib/content/loader";

const docs = getAllQuestionsFlat().map((q) => {
  const url = q.kind === "interview" ? `/interview/${q.sectionSlug}/${q.id}` : `/algo/${q.sectionSlug}/${q.id}`;
  const title = q.kind === "interview" ? q.vi : q.title;
  const snippet = q.kind === "interview" ? q.en : q.summary;
  return {
    id: q.id,
    kind: q.kind,
    url,
    sectionTitle: q.sectionTitle,
    title,
    snippet,
    tags: q.kind === "interview" ? q.tags : [q.pattern],
    level: q.kind === "interview" ? q.level : q.difficulty,
  };
});

const outPath = path.join(process.cwd(), "public", "search-index.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(docs), "utf-8");
console.log(`[build-search-index] đã ghi ${docs.length} câu vào ${path.relative(process.cwd(), outPath)}`);
