---
title: Frontend
slug: frontend
kind: interview
order: 2
description: JS/TS, React chuyên sâu, CSS/HTML, performance, a11y, testing
updated: 2026-12-01
---

### fe-001
<!-- meta: level=senior; tags=javascript,event-loop -->
**VI:** Giải thích Event Loop trong JavaScript. Thứ tự thực thi giữa microtask (Promise) và macrotask (setTimeout)?
**EN:** Explain the JavaScript Event Loop. What is the execution order between microtasks and macrotasks?

**Trả lời chi tiết:**
- Call stack luôn chạy hết sync code hiện tại trước (run-to-completion). Khi call stack rỗng, event loop chạy hết toàn bộ microtask queue trước, rồi mới lấy đúng 1 task từ macrotask queue.
- Microtask: `Promise.then/catch/finally`, `queueMicrotask()`.
- Macrotask: `setTimeout`, `setInterval`, I/O callback.
- Ví dụ: `console.log(1); setTimeout(() => console.log(2), 0); Promise.resolve().then(() => console.log(3)); console.log(4);` in ra `1, 4, 3, 2`.

**Câu hỏi follow-up thường gặp:** `async/await` có tạo macrotask mới không? (Không — `await` lên lịch phần còn lại như một microtask).

---

### fe-002
<!-- meta: level=senior; tags=react,rendering -->
**VI:** Giải thích Virtual DOM và Reconciliation trong React. `key` prop ảnh hưởng gì tới diffing?
**EN:** Explain Virtual DOM and Reconciliation in React. How does the `key` prop affect diffing?

**Trả lời chi tiết:**
- Virtual DOM là cấu trúc dữ liệu JS nhẹ đại diện cho UI mong muốn, rẻ hơn thao tác DOM thật.
- React diff 2 cây (heuristic O(n)): khác type thì unmount/mount lại hoàn toàn; cùng type thì chỉ update props và đệ quy diff children.
- Không có `key` ổn định, React so sánh children theo index — reorder/insert giữa list gây re-render thừa hoặc mất state local (ví dụ input đang focus bị reset).
- `key` là identity ổn định giúp React match đúng phần tử cũ/mới dù đổi vị trí, nên dùng id dữ liệu, không dùng index khi list có thể sắp xếp lại.

**Câu hỏi follow-up thường gặp:** Vì sao không nên dùng index làm key khi list có thể reorder?

---
