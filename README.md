# Ôn Tập Phỏng Vấn

Web công khai, tĩnh hoàn toàn (SSG), để ôn tập câu hỏi phỏng vấn frontend/backend/database và luyện thuật toán. Next.js App Router + TypeScript + Tailwind + shadcn/ui, tìm kiếm full-text bằng Orama, highlight code bằng Shiki.

## Yêu cầu

- Node.js 20+
- pnpm

## Phát triển

```bash
pnpm install
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Quy trình thêm nội dung

Nội dung được viết dưới dạng markdown theo spec trong `CONTENT-SPEC.md`, đặt tại `content/interview/*.md` và `content/algo/*.md`.

```bash
# đồng bộ file .md từ các nguồn nội dung (đường dẫn thư mục nguồn, không commit vào repo)
INTERVIEW_CONTENT_SRC=/path/to/interview/md ALGO_CONTENT_SRC=/path/to/algo/md pnpm sync-content

# kiểm tra nội dung đúng spec trước khi commit
pnpm lint:content
```

`pnpm lint:content` thoát với mã lỗi khác 0 nếu có file không đúng spec (thiếu frontmatter, sai định dạng id, chứa thông tin cá nhân, v.v.) — luôn chạy lệnh này trước khi commit nội dung mới.

## Build

```bash
pnpm lint:content && pnpm build
```

Build tạo lại search index (`public/search-index.json`) rồi chạy `next build`, xuất toàn bộ trang dưới dạng static (không có API route).

## Deploy lên Vercel

1. Import repo này vào Vercel, framework tự nhận diện là **Next.js**.
2. Build command: `pnpm build` (đã bao gồm bước tạo search index).
3. Output: mặc định của Next.js App Router, không cần cấu hình thêm (không dùng `output: export`).
4. Mỗi lần thêm/sửa nội dung: chạy `pnpm sync-content` rồi `pnpm lint:content` ở local trước khi commit và push, để đảm bảo nội dung hợp lệ trước khi Vercel build.

## Scripts

| Lệnh | Mô tả |
| --- | --- |
| `pnpm dev` | Chạy dev server (tự build search index trước) |
| `pnpm build` | Build production (tự build search index trước) |
| `pnpm start` | Chạy server production sau khi build |
| `pnpm lint` | ESLint |
| `pnpm sync-content` | Đồng bộ file `.md` nguồn vào `content/` |
| `pnpm lint:content` | Kiểm tra toàn bộ `content/**/*.md` đúng spec |
