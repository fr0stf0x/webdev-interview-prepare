import fs from "node:fs";
import path from "node:path";

const INTERVIEW_SRC = process.env.INTERVIEW_CONTENT_SRC;
const ALGO_SRC = process.env.ALGO_CONTENT_SRC;
const IGNORE_FILES = new Set(["progress.md", "memory.md"]);

if (!INTERVIEW_SRC || !ALGO_SRC) {
  console.error(
    "[sync-content] thiếu biến môi trường INTERVIEW_CONTENT_SRC và/hoặc ALGO_CONTENT_SRC (đường dẫn thư mục nguồn chứa file .md)."
  );
  process.exit(1);
}

function syncDir(src: string, destRel: string): number {
  const dest = path.join(process.cwd(), "content", destRel);
  if (!fs.existsSync(src)) {
    console.log(`[sync-content] bỏ qua, không tìm thấy: ${src}`);
    return 0;
  }
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs
    .readdirSync(src)
    .filter((f) => f.toLowerCase().endsWith(".md") && !IGNORE_FILES.has(f.toLowerCase()));
  for (const file of entries) {
    fs.copyFileSync(path.join(src, file), path.join(dest, file));
    console.log(`[sync-content] đã copy ${destRel}/${file}`);
  }
  return entries.length;
}

const interviewCount = syncDir(INTERVIEW_SRC, "interview");
const algoCount = syncDir(ALGO_SRC, "algo");
console.log(`[sync-content] xong: ${interviewCount} file interview, ${algoCount} file algo.`);
