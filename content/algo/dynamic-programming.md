---
title: Dynamic Programming
slug: dynamic-programming
kind: algo
order: 5
description: DP cơ bản — Kadane, 1D DP
updated: 2026-12-01
---

### lc-0053
<!-- meta: difficulty=medium; pattern=kadane; leetcode=https://leetcode.com/problems/maximum-subarray/ -->
**Bài:** Maximum Subarray
**Đề bài tóm tắt:** Array số nguyên (có thể âm), tìm tổng subarray liên tiếp lớn nhất.
**Problem (EN):** Given an integer array (which may include negative numbers), find the largest sum of any contiguous non-empty subarray.
**Gợi ý:**
- Brute force tính mọi tổng con — O(n²)/O(n³).
- Nghĩ theo kiểu DP: nếu biết "tổng tốt nhất của subarray kết thúc tại vị trí i-1", thì tổng tốt nhất kết thúc tại i là `max(nums[i], best(i-1) + nums[i])`.
- Nếu cộng thêm phần trước làm nó tệ hơn chính `nums[i]`, thì "bỏ của chạy lấy người", bắt đầu lại từ i — đây chính là Kadane's algorithm.
**Hints (EN):**
- Brute force evaluates every subarray sum — O(n²) or O(n³).
- Think in DP terms: if you know the maximum subarray sum ending at index `i - 1`, then the best sum ending at `i` is `max(nums[i], best(i - 1) + nums[i])`.
- If extending the previous subarray makes the sum worse than `nums[i]` alone, discard it and start fresh at `i` — this is Kadane's algorithm.
**Lời giải:**
```ts
function maxSubArray(nums: number[]): number {
  let curr = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Có cách Divide & Conquer O(n log n) (chia nửa, tổng tốt nhất nằm hoàn toàn trái / hoàn toàn phải / bắc cầu qua giữa) — đáng nhắc nếu interviewer hỏi "cách khác?", nhưng Kadane vẫn là câu trả lời tối ưu chính. Edge case: toàn số âm → đáp án là số âm lớn nhất, không phải 0 (không được coi "không chọn gì" là hợp lệ); array 1 phần tử → trả chính nó.
**Trade-offs (EN):** A Divide & Conquer approach runs in O(n log n) (split in half; the best subarray lies entirely on the left, entirely on the right, or crosses the midpoint) — worth mentioning if asked for an alternative, though Kadane's algorithm remains the primary optimal answer. Edge cases: all negative numbers → return the largest (least negative) element, not `0` (empty subarray is not valid); single-element array → return that element.

---
