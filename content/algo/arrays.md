---
title: Arrays
slug: arrays
kind: algo
order: 1
description: Array, hashmap, two pointers — pattern hay gặp interview
updated: 2026-12-01
---

### lc-0001
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/two-sum/ -->
**Bài:** Two Sum
**Đề bài tóm tắt:** Cho array `nums` và `target`, tìm 2 index `i, j` (khác nhau) sao cho `nums[i] + nums[j] = target`. Giả sử luôn có đúng 1 nghiệm.
**Problem (EN):** Given an integer array `nums` and an integer `target`, return two distinct indices `i` and `j` such that `nums[i] + nums[j] = target`. Assume there is always exactly one valid solution.
**Gợi ý:**
- Brute force: thử mọi cặp — chạy được nhưng O(n²).
- Với mỗi số, cái cần biết là "số bù" (`target - num`) đã từng xuất hiện chưa. Cấu trúc nào cho lookup O(1)?
- Duyệt 1 lần, lưu `value → index` vào map; kiểm tra map *trước khi* set giá trị hiện tại vào.
**Hints (EN):**
- Brute force: check every pair — works, but takes O(n²) time.
- For each number, you only need to know whether its complement (`target - num`) has appeared before. Which data structure gives O(1) lookup?
- Make a single pass storing `value → index` in a map; check the map *before* inserting the current value.
**Lời giải:**
```ts
function twoSum(nums: number[], target: number): number[] {
  const map = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) return [map.get(complement)!, i];
    map.set(nums[i], i);
  }
  return [];
}
```
**Độ phức tạp:** Time O(n), Space O(n)
**Trade-off & edge case:** Brute force O(n²) không tốn thêm space nhưng chậm với n lớn; hashmap đổi space lấy time — hầu như luôn đáng trong interview. Edge case: nums có giá trị trùng (`[3,3]`, target `6`) vẫn đúng vì ta check map trước khi set giá trị hiện tại, nên không tự match với chính mình.
**Trade-offs (EN):** Brute force uses O(1) extra space but runs in O(n²), which is too slow for large `n`; a hash map trades space for time and is almost always preferred in interviews. Edge case: duplicate values (e.g. `[3, 3]`, target `6`) still work because we check the map before inserting the current element, avoiding self-matching.

---

### lc-0121
<!-- meta: difficulty=easy; pattern=array-greedy; leetcode=https://leetcode.com/problems/best-time-to-buy-and-sell-stock/ -->
**Bài:** Best Time to Buy and Sell Stock
**Đề bài tóm tắt:** Array `prices` theo ngày, chỉ mua 1 lần + bán 1 lần sau đó, tìm lợi nhuận tối đa (0 nếu không có lợi nhuận).
**Problem (EN):** Given an array `prices` where `prices[i]` is the stock price on day `i`, find the maximum profit from at most one buy followed by one sell on a later day (return `0` if no profit is possible).
**Gợi ý:**
- Brute force: thử mọi cặp mua ngày i / bán ngày j > i — O(n²).
- Đi 1 lần từ trái qua phải; tại mỗi ngày tự hỏi "nếu bán hôm nay, giá mua tốt nhất là giá thấp nhất mình từng thấy trước đó".
- Chỉ cần theo dõi 1 biến `minPrice` khi đi — không cần nhìn lại quá khứ.
**Hints (EN):**
- Brute force: try every buy day `i` and sell day `j > i` — O(n²).
- Scan left to right in a single pass; on each day, ask: "if I sell today, the best buy price is the lowest price seen so far."
- Track just one variable, `minPrice`, as you scan — no need to look back.
**Lời giải:**
```ts
function maxProfit(prices: number[]): number {
  let minPrice = Infinity;
  let best = 0;
  for (const p of prices) {
    minPrice = Math.min(minPrice, p);
    best = Math.max(best, p - minPrice);
  }
  return best;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Về bản chất đây là 1 dạng DP 1 chiều / Kadane-style (giữ best-state khi quét qua array). Brute force dễ nghĩ nhưng không pass với n lớn; one-pass tối ưu và không khó hơn để code đúng. Edge case: giá giảm liên tục → profit = 0; array rỗng hoặc 1 phần tử → 0.
**Trade-offs (EN):** Conceptually, this is a 1D DP / Kadane-style scan that maintains the best state as you traverse the array. Brute force is straightforward but fails on large inputs; the one-pass greedy approach is optimal and just as clean to implement. Edge cases: strictly decreasing prices → profit `0`; empty or single-element array → `0`.

---

### lc-0015
<!-- meta: difficulty=medium; pattern=two-pointers; leetcode=https://leetcode.com/problems/3sum/ -->
**Bài:** 3Sum
**Đề bài tóm tắt:** Array số nguyên, tìm tất cả bộ 3 phần tử (không trùng lặp bộ) có tổng = 0.
**Problem (EN):** Given an integer array, return all unique triplets of elements whose sum equals `0`.
**Gợi ý:**
- Brute force 3 vòng lặp O(n³), lại phải lọc duplicate khá rối.
- Sort array trước. Cố định 1 số ở vị trí `i`, phần còn lại trở thành bài toán "tìm 2 số có tổng = -nums[i]" trên array đã sort.
- 2Sum trên array đã sort giải được bằng two pointers O(n). Sort cũng giúp bỏ qua duplicate dễ dàng (so sánh với phần tử liền trước).
**Hints (EN):**
- Brute force with three nested loops takes O(n³) and makes deduplication messy.
- Sort the array first. Fix one element at index `i`, reducing the rest to finding two numbers that sum to `-nums[i]` in a sorted array.
- Sorted 2Sum can be solved in O(n) with two pointers. Sorting also makes skipping duplicates trivial by comparing against the previous element.
**Lời giải:**
```ts
function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const result: number[][] = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let left = i + 1;
    let right = nums.length - 1;
    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];
      if (sum === 0) {
        result.push([nums[i], nums[left], nums[right]]);
        left++;
        right--;
        while (left < right && nums[left] === nums[left - 1]) left++;
        while (left < right && nums[right] === nums[right + 1]) right--;
      } else if (sum < 0) {
        left++;
      } else {
        right--;
      }
    }
  }
  return result;
}
```
**Độ phức tạp:** Time O(n²) (sort O(n log n) + vòng ngoài × two-pointers O(n²)), Space O(log n)–O(n) tuỳ engine sort (chưa tính output)
**Trade-off & edge case:** Có thể dùng HashSet để tìm pair tổng `-nums[i]` thay two-pointers (vẫn O(n²)) nhưng xử lý duplicate phức tạp hơn nhiều so với sort + two-pointer. Edge case: array < 3 phần tử → `[]`; nhiều số 0 (`[0,0,0]`); toàn dương hoặc toàn âm → không có nghiệm.
**Trade-offs (EN):** You can use a HashSet to find pairs summing to `-nums[i]` (still O(n²)), but deduplication is much messier than sorting plus two pointers. Edge cases: fewer than 3 elements → `[]`; multiple zeros (`[0, 0, 0]`); all-positive or all-negative arrays → no valid triplets.

---
