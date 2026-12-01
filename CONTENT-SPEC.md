# Content spec — Study site (public, deploy Vercel)

Web ôn tập công khai, đọc nội dung trực tiếp từ các file markdown dưới đây lúc build. Mọi file nội dung PHẢI theo spec này; build sẽ fail nếu sai.

## 1. Vị trí file (nguồn sự thật, ổn định — không ghi vào thư mục thread tạm)

- Interview Vault: `/home/thaotang/.openmausbot/workspaces/9fa38353-1daf-4b6e-a21a-2eaf9e475e21/<section>.md`
- Algo Coach: `/home/thaotang/.openmausbot/workspaces/a4973d9b-af6e-4c21-965d-63b4704b0fa5/algo/<topic>.md`
- File không phải nội dung (progress.md, algo-log.md, MEMORY.md) bị bỏ qua.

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

**Câu hỏi follow-up thường gặp:** ...

---
```

- Prefix id theo mục: `fun`, `fe`, `be`, `db`, `trend`, `ai`, `beh` + 3 chữ số.
- `level`: `mid` | `senior` | `staff`. `tags`: chữ thường, ngăn bởi dấu phẩy.
- Câu mới luôn nhận số tiếp theo; không đánh số lại câu cũ.

## 4. Bài thuật toán (kind: algo)

```markdown
### lc-0001
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/two-sum/ -->
**Bài:** Two Sum
**Đề bài tóm tắt:** ...
**Gợi ý:** ...            (có thể nhiều bullet, xếp từ gợi ý nhẹ → mạnh)
**Lời giải:**
```ts
...
```
**Độ phức tạp:** Time O(n), Space O(n)
**Trade-off & edge case:** ...

---
```

- id: `lc-` + số LeetCode 4 chữ số; bài không phải LeetCode dùng `algo-` + slug.
- `difficulty`: easy | medium | hard. Code lời giải bằng TypeScript.
- Không đặt heading `##` bên trong một bài.

## 5. Quy tắc chung

- UTF-8, code block luôn có ngôn ngữ (```ts, ```sql...).
- Không chứa thông tin cá nhân của chủ (tên, email, công ty) — web là công khai.
- Không HTML thô ngoài comment `<!-- meta: ... -->`.
