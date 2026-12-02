import matter from "gray-matter";
import type {
  AlgoQuestion,
  Difficulty,
  FrontMatter,
  InterviewFollowUp,
  InterviewQuestion,
  Level,
  ParsedFile,
  Question,
} from "./types";

const SLUG_RE = /^[a-z0-9-]+$/;
const LEVELS: Level[] = ["mid", "senior", "staff"];
const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
const INTERVIEW_ID_PREFIXES = ["fun", "fe", "be", "db", "trend", "ai", "beh"];
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

function toDateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "");
}

function parseMeta(raw: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const pair of raw.split(";")) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (key) meta[key] = value;
  }
  return meta;
}

function splitBlocks(body: string): { id: string; raw: string }[] {
  const headingRe = /^###\s+(\S+)\s*$/gm;
  const heads: { id: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(body))) {
    heads.push({ id: m[1], start: m.index, end: m.index + m[0].length });
  }
  return heads.map((h, i) => ({
    id: h.id,
    raw: body.slice(h.end, i + 1 < heads.length ? heads[i + 1].start : body.length),
  }));
}

function checkNoRawHtml(raw: string, errors: string[], id: string) {
  const withoutMeta = raw.replace(/<!--[\s\S]*?-->/g, "");
  const withoutCode = withoutMeta.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  if (/<[a-zA-Z/][^>]*>/.test(withoutCode)) {
    errors.push(`${id}: không được chứa HTML thô ngoài comment meta`);
  }
}

function checkPersonalInfo(raw: string, errors: string[], id: string) {
  // Bỏ qua email mẫu trong ví dụ (example.com, test, a@b.com…)
  const PLACEHOLDER_EMAIL_RE = /[A-Za-z0-9._%+-]+@(?:[a-z]{1,2}\.(?:com|net|org)|(?:[A-Za-z0-9-]+\.)*(?:example|test|localhost|invalid)(?:\.[a-z]{2,})?)\b/g;
  if (EMAIL_RE.test(raw.replace(PLACEHOLDER_EMAIL_RE, ""))) {
    errors.push(`${id}: có vẻ chứa địa chỉ email — không được đưa thông tin cá nhân vào nội dung công khai`);
  }
}

function parseStructuredFollowUps(raw: string, questionId: string, errors: string[]): InterviewFollowUp[] {
  const section = raw.match(/\*\*Follow-up:\*\*\s*([\s\S]*?)(?=\n---\s*$|$)/)?.[1];
  if (!section) return [];

  const headingRe = /^####\s+(fu-\d+)\s*$/gm;
  const headings: { id: string; start: number; end: number }[] = [];
  let match: RegExpExecArray | null;
  while ((match = headingRe.exec(section))) {
    headings.push({ id: match[1], start: match.index, end: match.index + match[0].length });
  }
  if (headings.length === 0) {
    errors.push(`${questionId}: **Follow-up:** phải có ít nhất một heading #### fu-N`);
    return [];
  }

  const seen = new Set<string>();
  const followUps: InterviewFollowUp[] = [];
  for (const [index, heading] of headings.entries()) {
    const contextId = `${questionId}/${heading.id}`;
    if (seen.has(heading.id)) {
      errors.push(`${contextId}: id follow-up bị lặp trong cùng câu`);
      continue;
    }
    seen.add(heading.id);

    const block = section.slice(heading.end, headings[index + 1]?.start ?? section.length);
    const vi = block.match(/\*\*VI:\*\*\s*(.+)/)?.[1]?.trim();
    const en = block.match(/\*\*EN:\*\*\s*(.+)/)?.[1]?.trim();
    const answerVi = block
      .match(/\*\*Trả lời:\*\*\s*([\s\S]*?)(?=\*\*Answer \(EN\):\*\*|$)/)?.[1]
      ?.trim();
    const answerEn = block.match(/\*\*Answer \(EN\):\*\*\s*([\s\S]*?)$/)?.[1]?.trim();

    if (!vi) errors.push(`${contextId}: thiếu **VI:**`);
    if (!en) errors.push(`${contextId}: thiếu **EN:**`);
    if (!answerVi) errors.push(`${contextId}: thiếu **Trả lời:**`);
    if (vi && en && answerVi) {
      followUps.push({ id: heading.id, vi, en, answerVi, answerEn: answerEn || undefined });
    }
  }
  return followUps;
}

function parseInterviewBlock(id: string, raw: string, sectionSlug: string, errors: string[]): InterviewQuestion | null {
  checkNoRawHtml(raw, errors, id);
  checkPersonalInfo(raw, errors, id);

  const prefix = id.match(/^[a-z]+/)?.[0] ?? "";
  if (!INTERVIEW_ID_PREFIXES.includes(prefix)) {
    errors.push(`${id}: prefix id không hợp lệ (phải là ${INTERVIEW_ID_PREFIXES.join("|")})`);
  }
  if (!/^[a-z]+-\d{3,}$/.test(id)) {
    errors.push(`${id}: id phải theo dạng <prefix>-### (ví dụ fe-001)`);
  }

  const metaMatch = raw.match(/<!--\s*meta:\s*([\s\S]*?)-->/);
  if (!metaMatch) {
    errors.push(`${id}: thiếu comment meta`);
    return null;
  }
  const meta = parseMeta(metaMatch[1]);
  const level = meta.level as Level;
  if (!LEVELS.includes(level)) {
    errors.push(`${id}: level không hợp lệ (phải là ${LEVELS.join("|")})`);
  }
  const tags = (meta.tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tags.length === 0) {
    errors.push(`${id}: thiếu tags`);
  } else if (tags.some((t) => t !== t.toLowerCase())) {
    errors.push(`${id}: tags phải viết chữ thường`);
  }

  const vi = raw.match(/\*\*VI:\*\*\s*(.+)/)?.[1]?.trim();
  const en = raw.match(/\*\*EN:\*\*\s*(.+)/)?.[1]?.trim();
  if (!vi) errors.push(`${id}: thiếu **VI:**`);
  if (!en) errors.push(`${id}: thiếu **EN:**`);

  const answerMatch = raw.match(
    /\*\*Trả lời chi tiết:\*\*\s*([\s\S]*?)(?=\*\*Detailed answer \(EN\):\*\*|\*\*Follow-up:\*\*|\*\*Câu hỏi follow-up thường gặp:\*\*|\n---\s*$|$)/
  );
  const answerVi = answerMatch?.[1]?.trim();
  if (!answerVi) errors.push(`${id}: thiếu **Trả lời chi tiết:**`);

  const answerEnMatch = raw.match(
    /\*\*Detailed answer \(EN\):\*\*\s*([\s\S]*?)(?=\*\*Follow-up:\*\*|\*\*Câu hỏi follow-up thường gặp:\*\*|\n---\s*$|$)/
  );
  const answerEn = answerEnMatch?.[1]?.trim();
  if (/\*\*Common follow-ups \(EN\):\*\*/.test(raw)) {
    errors.push(`${id}: **Common follow-ups (EN):** không còn được hỗ trợ; dùng các khối #### fu-N`);
  }

  let followUps = parseStructuredFollowUps(raw, id, errors);
  if (followUps.length === 0 && !/\*\*Follow-up:\*\*/.test(raw)) {
    const legacy = raw
      .match(/\*\*Câu hỏi follow-up thường gặp:\*\*\s*([\s\S]*?)(?=\n---\s*$|$)/)?.[1]
      ?.trim();
    if (legacy) followUps = [{ id: "fu-1", vi: legacy, en: legacy }];
  }


  if (!vi || !en || !answerVi || !LEVELS.includes(level) || tags.length === 0) return null;

  return {
    kind: "interview",
    id,
    sectionSlug,
    level,
    tags,
    vi,
    en,
    answerVi,
    answerEn: answerEn || undefined,
    followUps,
  };
}

function parseAlgoBlock(id: string, raw: string, sectionSlug: string, errors: string[]): AlgoQuestion | null {
  checkNoRawHtml(raw, errors, id);
  checkPersonalInfo(raw, errors, id);

  if (!/^lc-\d{4}$/.test(id) && !/^algo-[a-z0-9-]+$/.test(id)) {
    errors.push(`${id}: id phải là lc-#### (4 số LeetCode) hoặc algo-<slug>`);
  }

  const metaMatch = raw.match(/<!--\s*meta:\s*([\s\S]*?)-->/);
  if (!metaMatch) {
    errors.push(`${id}: thiếu comment meta`);
    return null;
  }
  const meta = parseMeta(metaMatch[1]);
  const difficulty = meta.difficulty as Difficulty;
  if (!DIFFICULTIES.includes(difficulty)) {
    errors.push(`${id}: difficulty không hợp lệ (phải là ${DIFFICULTIES.join("|")})`);
  }
  const pattern = meta.pattern;
  if (!pattern) errors.push(`${id}: thiếu pattern`);

  const title = raw.match(/\*\*Bài:\*\*\s*(.+)/)?.[1]?.trim();
  const summary = raw.match(/\*\*Đề bài tóm tắt:\*\*\s*(.+)/)?.[1]?.trim();
  if (!title) errors.push(`${id}: thiếu **Bài:**`);
  if (!summary) errors.push(`${id}: thiếu **Đề bài tóm tắt:**`);

  const summaryEn = raw.match(/\*\*Problem \(EN\):\*\*\s*(.+)/)?.[1]?.trim();

  const toBullets = (block: string) =>
    block
      .split("\n")
      .map((l) => l.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
  const hintsBlock =
    raw.match(/\*\*Gợi ý:\*\*\s*([\s\S]*?)(?=\*\*Hints \(EN\):\*\*|\*\*Lời giải:\*\*)/)?.[1] ?? "";
  const hints = toBullets(hintsBlock);
  if (hints.length === 0) errors.push(`${id}: thiếu **Gợi ý:**`);
  const hintsEnBlock = raw.match(/\*\*Hints \(EN\):\*\*\s*([\s\S]*?)(?=\*\*Lời giải:\*\*)/)?.[1];
  const hintsEn = hintsEnBlock === undefined ? [] : toBullets(hintsEnBlock);
  if (hintsEnBlock !== undefined && hintsEn.length !== hints.length) {
    errors.push(`${id}: **Hints (EN):** phải có cùng số gợi ý với **Gợi ý:** (${hintsEn.length} ≠ ${hints.length})`);
  }

  const codeMatch = raw.match(/\*\*Lời giải:\*\*\s*```(\w+)\n([\s\S]*?)```/);
  if (!codeMatch) {
    errors.push(`${id}: thiếu code block **Lời giải:** (phải có ngôn ngữ, ví dụ \`\`\`ts)`);
  }
  const solutionLang = codeMatch?.[1];
  const solutionCode = codeMatch?.[2]?.trimEnd();
  if (solutionLang && solutionLang.toLowerCase() !== "ts" && solutionLang.toLowerCase() !== "typescript") {
    errors.push(`${id}: lời giải phải dùng TypeScript (\`\`\`ts)`);
  }

  const complexity = raw.match(/\*\*Độ phức tạp:\*\*\s*(.+)/)?.[1]?.trim();
  if (!complexity) errors.push(`${id}: thiếu **Độ phức tạp:**`);

  const tradeoffMatch = raw.match(
    /\*\*Trade-off & edge case:\*\*\s*([\s\S]*?)(?=\*\*Trade-offs \(EN\):\*\*|\n---\s*$|$)/
  );
  const tradeoffs = tradeoffMatch?.[1]?.trim();
  if (!tradeoffs) errors.push(`${id}: thiếu **Trade-off & edge case:**`);
  const tradeoffsEn = raw
    .match(/\*\*Trade-offs \(EN\):\*\*\s*([\s\S]*?)(?=\n---\s*$|$)/)?.[1]
    ?.trim();


  if (!title || !summary || hints.length === 0 || !solutionCode || !complexity || !tradeoffs || !DIFFICULTIES.includes(difficulty) || !pattern) {
    return null;
  }

  return {
    kind: "algo",
    id,
    sectionSlug,
    difficulty,
    pattern,
    leetcode: meta.leetcode || undefined,
    title,
    summary,
    summaryEn: summaryEn || undefined,
    hints,
    hintsEn: hintsEn.length === hints.length ? hintsEn : undefined,
    solutionLang: solutionLang ?? "ts",
    solutionCode,
    complexity,
    tradeoffs,
    tradeoffsEn: tradeoffsEn || undefined,
  };
}

export function parseContentFile(filename: string, raw: string): ParsedFile {
  const errors: string[] = [];
  const { data, content } = matter(raw);

  const fm = data as Record<string, unknown>;
  const requiredKeys = ["title", "slug", "kind", "order", "description", "updated"];
  for (const key of requiredKeys) {
    if (fm[key] === undefined || fm[key] === null || fm[key] === "") {
      errors.push(`frontmatter: thiếu '${key}'`);
    }
  }
  const kind = fm.kind as string;
  if (kind !== "interview" && kind !== "algo") {
    errors.push(`frontmatter: kind phải là 'interview' hoặc 'algo'`);
  }
  const slug = String(fm.slug ?? "");
  if (!SLUG_RE.test(slug)) {
    errors.push(`frontmatter: slug '${slug}' phải là a-z0-9-`);
  }
  const expectedSlug = filename.replace(/\.md$/, "");
  if (slug && slug !== expectedSlug) {
    errors.push(`frontmatter: slug '${slug}' phải trùng tên file '${expectedSlug}'`);
  }
  const order = Number(fm.order);
  if (!Number.isFinite(order)) {
    errors.push(`frontmatter: order phải là số`);
  }

  if (errors.some((e) => e.startsWith("frontmatter"))) {
    return { file: filename, frontMatter: null, questions: [], errors };
  }

  const frontMatter: FrontMatter = {
    title: String(fm.title),
    slug,
    kind: kind as "interview" | "algo",
    order,
    description: String(fm.description),
    updated: toDateString(fm.updated),
  };

  const blocks = splitBlocks(content);
  const seenIds = new Set<string>();
  const questions: Question[] = [];
  for (const block of blocks) {
    if (seenIds.has(block.id)) {
      errors.push(`${block.id}: id bị lặp lại trong file`);
      continue;
    }
    seenIds.add(block.id);
    const question =
      frontMatter.kind === "interview"
        ? parseInterviewBlock(block.id, block.raw, frontMatter.slug, errors)
        : parseAlgoBlock(block.id, block.raw, frontMatter.slug, errors);
    if (question) questions.push(question);
  }

  return { file: filename, frontMatter, questions, errors };
}
