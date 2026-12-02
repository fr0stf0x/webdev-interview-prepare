export type Level = "mid" | "senior" | "staff";
export type Difficulty = "easy" | "medium" | "hard";

export interface FrontMatter {
  title: string;
  slug: string;
  kind: "interview" | "algo";
  order: number;
  description: string;
  updated: string;
}

export interface InterviewQuestion {
  kind: "interview";
  id: string;
  sectionSlug: string;
  level: Level;
  tags: string[];
  vi: string;
  en: string;
  answerVi: string;
  answerEn?: string;
  followUps: InterviewFollowUp[];
}

export interface InterviewFollowUp {
  id: string;
  vi: string;
  en: string;
  answerVi?: string;
  answerEn?: string;
}

export interface AlgoQuestion {
  kind: "algo";
  id: string;
  sectionSlug: string;
  difficulty: Difficulty;
  pattern: string;
  leetcode?: string;
  title: string;
  summary: string;
  summaryEn?: string;
  hints: string[];
  hintsEn?: string[];
  solutionLang: string;
  solutionCode: string;
  complexity: string;
  tradeoffs: string;
  tradeoffsEn?: string;
}

export type Question = InterviewQuestion | AlgoQuestion;

export interface ParsedFile {
  file: string;
  frontMatter: FrontMatter | null;
  questions: Question[];
  errors: string[];
}

export interface Section extends FrontMatter {
  questions: Question[];
}
