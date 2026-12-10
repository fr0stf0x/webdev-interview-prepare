---
title: Stack & Queue
slug: stacks-queues
kind: algo
order: 3
description: Stack và queue — pattern LIFO/FIFO hay gặp
updated: 2026-12-10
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

### lc-0739
<!-- meta: difficulty=medium; pattern=monotonic-stack; leetcode=https://leetcode.com/problems/daily-temperatures/ -->
**Bài:** Daily Temperatures
**Đề bài tóm tắt:** Cho mảng nhiệt độ hàng ngày `temperatures`, với mỗi ngày `i` hãy tính số ngày phải chờ để gặp ngày ấm hơn gần nhất (nếu không có thì trả về `0`).
**Problem (EN):** Given an array of daily `temperatures`, return an array where each index `i` holds the number of days you must wait for a warmer temperature (or `0` if none exists).
**Gợi ý:**
- Brute force: tại mỗi ngày `i`, duyệt sang phải tìm phần tử đầu tiên lớn hơn `temperatures[i]` — tốn O(n²).
- Đây là dạng kinh điển "Next Greater Element": ta chỉ cần nhớ những ngày trước đó chưa tìm được ngày ấm hơn.
- Dùng monotonic decreasing stack lưu **index** các ngày đang chờ: khi gặp `temperatures[i]` nóng hơn đỉnh stack, pop ra và điền `i - prevIdx` ngay lập tức.
**Hints (EN):**
- Brute force scans right from each day `i` to find the first warmer day — O(n²).
- This is the classic "Next Greater Element" pattern: you only need to remember earlier days still waiting for a warmer temperature.
- Maintain a monotonic decreasing stack of day **indices**: whenever `temperatures[i]` exceeds the stack top's temperature, pop it and record `i - prevIdx`.
**Lời giải:**
```ts
function dailyTemperatures(temperatures: number[]): number[] {
  const result = new Array<number>(temperatures.length).fill(0);
  const stack: number[] = [];

  for (let i = 0; i < temperatures.length; i++) {
    while (
      stack.length > 0 &&
      temperatures[i] > temperatures[stack[stack.length - 1]]
    ) {
      const prevIdx = stack.pop()!;
      result[prevIdx] = i - prevIdx;
    }
    stack.push(i);
  }

  return result;
}
```
**Độ phức tạp:** Time O(n) (mỗi index được push tối đa 1 lần và pop tối đa 1 lần), Space O(n)
**Trade-off & edge case:** Brute force O(n²) sẽ TLE khi `n = 10^5`. Có một biến thể duyệt ngược từ phải sang trái nhảy theo mảng `result` đạt O(1) extra space, nhưng khó chứng minh hơn và dễ viết sai; monotonic stack là pattern đa năng áp dụng được cho hàng loạt bài (Stock Span, Largest Rectangle in Histogram). Edge case: nhiệt độ giảm dần hoặc bằng nhau hoàn toàn → toàn `0`; nhiệt độ tăng dần liên tục → `[1, 1, ..., 0]`; mảng 1 phần tử → `[0]`.
**Trade-offs (EN):** Brute force O(n²) times out for `n = 10^5`. A reverse-pass solution jumping via `result` achieves O(1) extra space, but is trickier to reason about; the monotonic stack is cleaner and transfers directly to related problems (Stock Span, Largest Rectangle in Histogram). Edge cases: strictly decreasing or equal temperatures → all `0`s; strictly increasing → `[1, 1, ..., 0]`; single-element array → `[0]`.

---
