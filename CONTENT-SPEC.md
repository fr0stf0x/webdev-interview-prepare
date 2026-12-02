# Content spec — Study site (public, deploy Vercel)

Web ôn tập công khai, đọc nội dung trực tiếp từ các file markdown dưới đây lúc build. Mọi file nội dung PHẢI theo spec này; build sẽ fail nếu sai.

## 1. Vị trí file (nguồn sự thật nằm trong repo)

- Câu hỏi phỏng vấn: `content/interview/<section>.md`
- Bài thuật toán: `content/algo/<topic>.md`
- Bot nội dung sửa trực tiếp các file này, sau đó:
  1. `git pull --rebase` trước khi sửa và trước khi commit
  2. `pnpm lint:content` phải pass (nên chạy cả `pnpm build` nếu sửa nhiều)
  3. `git add content/...` — chỉ add đúng file mình sửa, không `git add -A`
  4. commit message dạng `content(<section>): ...`, không có dòng Co-Authored-By / Generated with
  5. `git push` (không force push). Push lên `main` sẽ tự deploy Vercel.
- File ghi chú riêng của bot (progress, log) để trong thư mục của bot, không đưa vào repo.
- `scripts/sync-content.ts` chỉ còn dùng khi cần import file từ ngoài vào (đặt `INTERVIEW_CONTENT_SRC`/`ALGO_CONTENT_SRC`).

## 2. Frontmatter bắt buộc ở đầu mỗi file

```yaml
---
title: Frontend            # tên hiển thị
slug: frontend             # trùng tên file, a-z0-9-
kind: interview            # interview | algo
order: 2                   # thứ tự trên trang chủ
description: JS/TS, React chuyên sâu, CSS/HTML, performance, a11y, testing
updated: 2026-12-01
---
```

## 3. Câu hỏi phỏng vấn (kind: interview)

Mỗi câu bắt đầu bằng heading cấp 3 có id ổn định (không bao giờ đổi, không tái sử dụng), sau đó là dòng meta:

```markdown
### fe-001
<!-- meta: level=senior; tags=javascript,event-loop -->
**VI:** ...
**EN:** ...

**Trả lời chi tiết:**
- ...

**Detailed answer (EN):**
- ...

**Follow-up:**

#### fu-1
**VI:** Câu hỏi follow-up bằng tiếng Việt?
**EN:** Follow-up question in English?
**Trả lời:**
- ...
**Answer (EN):**
- ...

#### fu-2
**VI:** ...
**EN:** ...
**Trả lời:**
- ...

---
```

- Prefix id theo mục: `fun`, `fe`, `be`, `db`, `trend`, `ai`, `beh` + 3 chữ số.
- `level`: `mid` | `senior` | `staff`. `tags`: chữ thường, ngăn bởi dấu phẩy.
- Câu mới luôn nhận số tiếp theo; không đánh số lại câu cũ.
- Khối `**Detailed answer (EN):**` là tuỳ chọn và nằm ngay sau `**Trả lời chi tiết:**`.
- Nhóm follow-up là tuỳ chọn, bắt đầu bằng `**Follow-up:**`. Mỗi follow-up dùng heading `#### fu-N`; id không được trùng trong cùng một câu.
- Trong mỗi follow-up, `**VI:**`, `**EN:**` và `**Trả lời:**` là bắt buộc; `**Answer (EN):**` là tuỳ chọn.
- Format cũ `**Câu hỏi follow-up thường gặp:** ...` vẫn được đọc như một follow-up `fu-1` chưa có đáp án riêng để tương thích trong giai đoạn chuyển đổi. Nội dung mới không dùng format cũ.
- Khi chưa có khối EN, giao diện tiếng Anh sẽ báo đang bổ sung và hiển thị tạm câu trả lời tiếng Việt.

## 4. Bài thuật toán (kind: algo)

```markdown
### lc-0001
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/two-sum/ -->
**Bài:** Two Sum
**Đề bài tóm tắt:** ...
**Problem (EN):** ...     (tuỳ chọn, 1 dòng, ngay sau khối VI)
**Gợi ý:** ...            (có thể nhiều bullet, xếp từ gợi ý nhẹ → mạnh)
**Hints (EN):** ...       (tuỳ chọn, ngay sau **Gợi ý:**, cùng số bullet và cùng thứ tự)
**Lời giải:**
```ts
...
```
**Độ phức tạp:** Time O(n), Space O(n)
**Trade-off & edge case:** ...
**Trade-offs (EN):** ...  (tuỳ chọn, ngay sau **Trade-off & edge case:**)

---
```

- id: `lc-` + số LeetCode 4 chữ số; bài không phải LeetCode dùng `algo-` + slug.
- `difficulty`: easy | medium | hard. Code lời giải bằng TypeScript.
- Không đặt heading `##` bên trong một bài.
- Các khối EN (`**Problem (EN):**`, `**Hints (EN):**`, `**Trade-offs (EN):**`) đều tuỳ chọn và độc lập; khối nào thiếu thì web ở chế độ EN hiện nội dung VI kèm banner "English answer coming soon". `**Hints (EN):**` nếu có phải cùng số bullet với `**Gợi ý:**` (lint:content báo lỗi nếu lệch). Code lời giải và `**Độ phức tạp:**` dùng chung cho cả hai ngôn ngữ.

## 5. Quy tắc chung

- UTF-8, code block luôn có ngôn ngữ (```ts, ```sql...).
- Không chứa thông tin cá nhân của chủ (tên, email, công ty) — web là công khai.
- Không HTML thô ngoài comment `<!-- meta: ... -->`.
