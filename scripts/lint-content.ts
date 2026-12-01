import fs from "node:fs";
import path from "node:path";
import { parseContentFile } from "../src/lib/content/parse";

const CONTENT_DIR = path.join(process.cwd(), "content");

function lintDir(dir: string): { files: number; errors: number } {
  if (!fs.existsSync(dir)) return { files: 0, errors: 0 };
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  let errorCount = 0;
  const allIds = new Set<string>();

  for (const filename of files) {
    const raw = fs.readFileSync(path.join(dir, filename), "utf-8");
    const parsed = parseContentFile(filename, raw);

    for (const q of parsed.questions) {
      if (allIds.has(q.id)) {
        parsed.errors.push(`${q.id}: id đã được dùng ở file khác — id không bao giờ được tái sử dụng`);
      }
      allIds.add(q.id);
    }

    if (parsed.errors.length > 0) {
      console.error(`\n✗ ${path.relative(process.cwd(), dir)}/${filename}`);
      for (const err of parsed.errors) {
        console.error(`  - ${err}`);
      }
      errorCount += parsed.errors.length;
    } else {
      console.log(`✓ ${path.relative(process.cwd(), dir)}/${filename} — ${parsed.questions.length} câu`);
    }
  }
  return { files: files.length, errors: errorCount };
}

const interview = lintDir(path.join(CONTENT_DIR, "interview"));
const algo = lintDir(path.join(CONTENT_DIR, "algo"));

const totalFiles = interview.files + algo.files;
const totalErrors = interview.errors + algo.errors;

console.log(`\n[lint-content] ${totalFiles} file kiểm tra, ${totalErrors} lỗi.`);

if (totalErrors > 0) {
  process.exit(1);
}
