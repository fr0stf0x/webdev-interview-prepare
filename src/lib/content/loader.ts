import fs from "node:fs";
import path from "node:path";
import { parseContentFile } from "./parse";
import { INTERVIEW_SECTIONS } from "./registry";
import type { AlgoQuestion, InterviewQuestion, Question, Section } from "./types";

const CONTENT_DIR = path.join(process.cwd(), "content");

function readMarkdownDir(dir: string): { filename: string; raw: string }[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((filename) => ({
      filename,
      raw: fs.readFileSync(path.join(dir, filename), "utf-8"),
    }));
}

let cache: { interview: Section[]; algo: Section[] } | null = null;

function loadAll(): { interview: Section[]; algo: Section[] } {
  if (cache) return cache;

  const interviewFiles = readMarkdownDir(path.join(CONTENT_DIR, "interview"));
  const parsedInterview = new Map<string, Section>();
  for (const { filename, raw } of interviewFiles) {
    const parsed = parseContentFile(filename, raw);
    if (!parsed.frontMatter || parsed.errors.length > 0) continue;
    parsedInterview.set(parsed.frontMatter.slug, {
      ...parsed.frontMatter,
      questions: parsed.questions,
    });
  }
  const interview: Section[] = INTERVIEW_SECTIONS.map((entry) => {
    const found = parsedInterview.get(entry.slug);
    if (found) return found;
    return {
      title: entry.title,
      slug: entry.slug,
      kind: "interview" as const,
      order: entry.order,
      description: entry.description,
      updated: "",
      questions: [],
    };
  }).sort((a, b) => a.order - b.order);

  const algoFiles = readMarkdownDir(path.join(CONTENT_DIR, "algo"));
  const algo: Section[] = [];
  for (const { filename, raw } of algoFiles) {
    const parsed = parseContentFile(filename, raw);
    if (!parsed.frontMatter || parsed.errors.length > 0) continue;
    algo.push({ ...parsed.frontMatter, questions: parsed.questions });
  }
  algo.sort((a, b) => a.order - b.order);

  cache = { interview, algo };
  return cache;
}

export function getInterviewSections(): Section[] {
  return loadAll().interview;
}

export function getAlgoSections(): Section[] {
  return loadAll().algo;
}

export function getInterviewSection(slug: string): Section | undefined {
  return getInterviewSections().find((s) => s.slug === slug);
}

export function getAlgoSection(slug: string): Section | undefined {
  return getAlgoSections().find((s) => s.slug === slug);
}

export function getInterviewQuestion(sectionSlug: string, id: string): InterviewQuestion | undefined {
  const section = getInterviewSection(sectionSlug);
  return section?.questions.find((q) => q.id === id) as InterviewQuestion | undefined;
}

export function getAlgoQuestion(sectionSlug: string, id: string): AlgoQuestion | undefined {
  const section = getAlgoSection(sectionSlug);
  return section?.questions.find((q) => q.id === id) as AlgoQuestion | undefined;
}

export function getAdjacentQuestions(
  kind: "interview" | "algo",
  sectionSlug: string,
  id: string
): { prev: Question | null; next: Question | null } {
  const section = kind === "interview" ? getInterviewSection(sectionSlug) : getAlgoSection(sectionSlug);
  if (!section) return { prev: null, next: null };
  const idx = section.questions.findIndex((q) => q.id === id);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? section.questions[idx - 1] : null,
    next: idx < section.questions.length - 1 ? section.questions[idx + 1] : null,
  };
}

export function getAllQuestionsFlat(): Array<
  Question & { sectionTitle: string }
> {
  const all = [...getInterviewSections(), ...getAlgoSections()];
  return all.flatMap((section) =>
    section.questions.map((q) => ({ ...q, sectionTitle: section.title }))
  );
}
