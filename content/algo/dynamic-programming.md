---
title: Dynamic Programming
slug: dynamic-programming
kind: algo
order: 5
description: DP cơ bản — Kadane, 1D DP
updated: 2026-12-10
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

### lc-0070
<!-- meta: difficulty=easy; pattern=dp-1d; leetcode=https://leetcode.com/problems/climbing-stairs/ -->
**Bài:** Climbing Stairs
**Đề bài tóm tắt:** Cần leo lên cầu thang `n` bậc, mỗi bước có thể leo 1 hoặc 2 bậc. Tính tổng số cách khác nhau để lên tới đỉnh.
**Problem (EN):** You are climbing a staircase with `n` steps and can climb either 1 or 2 steps at a time. Return the total number of distinct ways to reach the top.
**Gợi ý:**
- Nghĩ ngược từ bậc `n`: bước cuối cùng trước khi đặt chân lên bậc `n` chỉ có thể xuất phát từ bậc `n - 1` hoặc bậc `n - 2`.
- Từ đó rút ra công thức truy hồi `dp[i] = dp[i - 1] + dp[i - 2]` (đệ quy thuần sẽ tốn O(2^n) do tính lặp lại bài toán con).
- Vì `dp[i]` chỉ phụ thuộc 2 giá trị liền trước, không cần giữ cả mảng `dp` — chỉ cần 2 biến lăn (`prev2`, `prev1`) để đạt Space O(1).
**Hints (EN):**
- Think backward from step `n`: the final move onto step `n` must come from either step `n - 1` or step `n - 2`.
- That yields the recurrence `dp[i] = dp[i - 1] + dp[i - 2]` (plain recursion takes O(2^n) due to overlapping subproblems).
- Since `dp[i]` only depends on the previous two states, drop the DP array and keep just two rolling variables (`prev2`, `prev1`) for O(1) space.
**Lời giải:**
```ts
function climbStairs(n: number): number {
  if (n <= 2) return n;
  let prev2 = 1;
  let prev1 = 2;
  for (let i = 3; i <= n; i++) {
    const curr = prev1 + prev2;
    prev2 = prev1;
    prev1 = curr;
  }
  return prev1;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Lộ trình chuẩn khi trình bày DP trong phỏng vấn: đệ quy thuần `O(2^n)` → top-down memoization `O(n)` time / `O(n)` space → bottom-up bảng `dp` `O(n)` / `O(n)` → nén trạng thái còn `O(1)` space (còn có nhân ma trận `O(log n)` nhưng hiếm khi cần trừ khi interviewer hỏi thêm). Edge case: `n = 1` → `1`; `n = 2` → `2`; với `n` rất lớn trong JS có thể vượt `Number.MAX_SAFE_INTEGER` (cần `BigInt` nếu đề không giới hạn `n ≤ 45`).
**Trade-offs (EN):** The classic DP progression to walk through in interviews is plain recursion `O(2^n)` → top-down memoization `O(n)` time / `O(n)` space → bottom-up tabulation `O(n)` / `O(n)` → rolling-variable compression `O(1)` space (matrix exponentiation reaches `O(log n)` if pushed further). Edge cases: `n = 1` → `1`; `n = 2` → `2`; very large `n` in JS exceeds `Number.MAX_SAFE_INTEGER` (requires `BigInt` if `n` is not bounded to `n ≤ 45`).

---
