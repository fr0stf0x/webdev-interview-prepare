---
title: Recursion & Backtracking
slug: recursion-backtracking
kind: algo
order: 8
description: Đệ quy, backtracking — choose/explore/un-choose
updated: 2026-12-01
---

### lc-0046
<!-- meta: difficulty=medium; pattern=backtracking; leetcode=https://leetcode.com/problems/permutations/ -->
**Bài:** Permutations
**Đề bài tóm tắt:** Array các số distinct, trả về tất cả hoán vị (permutation) có thể.
**Problem (EN):** Given an array of distinct integers, return all possible permutations.
**Gợi ý:**
- Nghĩ theo kiểu "xây dần": tại mỗi bước chọn 1 số chưa dùng để thêm vào permutation hiện tại.
- Đệ quy tiếp với phần còn lại, rồi "bỏ lại" (backtrack) để thử lựa chọn khác.
- Pattern kinh điển: choose → explore → un-choose.
**Hints (EN):**
- Think incrementally: at each step, pick one unused number to append to the current permutation.
- Recurse on the remaining choices, then undo your pick (backtrack) to try the next candidate.
- Classic backtracking pattern: choose → explore → un-choose.
**Lời giải:**
```ts
function permute(nums: number[]): number[][] {
  const result: number[][] = [];
  const used = new Array(nums.length).fill(false);
  const path: number[] = [];

  function backtrack(): void {
    if (path.length === nums.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }

  backtrack();
  return result;
}
```
**Độ phức tạp:** Time O(n! × n), Space O(n! × n) cho output + O(n) cho recursion stack/used/path
**Trade-off & edge case:** Có cách swap-in-place (Heap's algorithm hoặc swap phần tử rồi backtrack) để bỏ mảng `used` — tiết kiệm chút space nhưng code khó đọc hơn; với n nhỏ (thường ≤ 8 trong interview) khác biệt không đáng kể. Edge case: array rỗng → `[[]]` (1 permutation rỗng); array 1 phần tử → `[[x]]`.
**Trade-offs (EN):** Swapping elements in place (e.g. Heap's algorithm or swap-and-backtrack) eliminates the `used` array and saves a small amount of space, but is harder to read; for small `n` (typically ≤ 8 in interviews), the difference is negligible. Edge cases: empty array → `[[]]` (one empty permutation); single-element array → `[[x]]`.

---
