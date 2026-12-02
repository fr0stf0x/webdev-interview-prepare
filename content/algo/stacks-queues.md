---
title: Stack & Queue
slug: stacks-queues
kind: algo
order: 3
description: Stack và queue — pattern LIFO/FIFO hay gặp
updated: 2026-12-01
---

### lc-0020
<!-- meta: difficulty=easy; pattern=stack; leetcode=https://leetcode.com/problems/valid-parentheses/ -->
**Bài:** Valid Parentheses
**Đề bài tóm tắt:** Chuỗi chỉ gồm `()[]{}`, kiểm tra chuỗi có hợp lệ không (mọi dấu mở đều có dấu đóng tương ứng, đúng thứ tự lồng nhau).
**Problem (EN):** Given a string containing only `()[]{}`, determine whether it is valid (every opening bracket has a matching closing bracket in the correct nested order).
**Gợi ý:**
- Dấu đóng phải khớp với dấu mở gần nhất chưa đóng — đó là tín hiệu của cấu trúc LIFO.
- Gặp dấu mở thì đẩy vào stack; gặp dấu đóng thì lấy ra phần tử trên cùng của stack và so khớp.
**Hints (EN):**
- Each closing bracket must match the most recent unclosed opening bracket — a classic LIFO signal.
- Push opening brackets onto a stack; on a closing bracket, pop the top of the stack and check whether it matches.
**Lời giải:**
```ts
function isValid(s: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0;
}
```
**Độ phức tạp:** Time O(n), Space O(n) (worst case toàn dấu mở)
**Trade-off & edge case:** Không có cách tối ưu hơn đáng kể — stack là lời giải chuẩn. Cách thay thế (replace lặp `()`, `[]`, `{}` bằng rỗng đến khi không đổi) là O(n²), tệ hơn. Edge case: chuỗi rỗng → `true`; chuỗi bắt đầu bằng dấu đóng (stack rỗng mà pop) → phải return `false` ngay; chuỗi toàn dấu mở → cuối cùng `stack.length !== 0`.
**Trade-offs (EN):** There is no meaningfully better approach — a stack is the canonical solution. Repeatedly replacing `()`, `[]`, and `{}` until nothing changes takes O(n²) and is much worse. Edge cases: empty string → `true`; string starting with a closing bracket (popping from an empty stack) → return `false` immediately; all opening brackets → `stack.length !== 0` at the end.

---
