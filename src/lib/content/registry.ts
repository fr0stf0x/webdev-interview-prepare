export interface SectionRegistryEntry {
  slug: string;
  title: string;
  description: string;
  order: number;
}

export const INTERVIEW_SECTIONS: SectionRegistryEntry[] = [
  { slug: "fundamentals", title: "Nền tảng", description: "Kiến thức nền: mạng, OS, Git, system design cơ bản.", order: 1 },
  { slug: "frontend", title: "Frontend", description: "JavaScript/TypeScript, React chuyên sâu, CSS/HTML, performance, a11y, testing.", order: 2 },
  { slug: "backend", title: "Backend", description: "API, kiến trúc service, auth, caching, hàng đợi.", order: 3 },
  { slug: "database", title: "Database", description: "SQL/NoSQL, indexing, transaction, scaling.", order: 4 },
  { slug: "trends", title: "Xu hướng công nghệ", description: "Xu hướng công cụ, framework, platform mới.", order: 5 },
  { slug: "ai", title: "AI", description: "LLM, RAG, agent, ứng dụng AI trong sản phẩm.", order: 6 },
  { slug: "behavioral", title: "Behavioral", description: "Câu hỏi hành vi, kinh nghiệm làm việc nhóm.", order: 7 },
];
