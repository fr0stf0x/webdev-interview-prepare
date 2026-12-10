---
title: Sorting & Searching
slug: sorting-searching
kind: algo
order: 9
description: Binary search, merge intervals và kỹ thuật tìm kiếm
updated: 2026-12-10
---

### lc-0056
<!-- meta: difficulty=medium; pattern=intervals; leetcode=https://leetcode.com/problems/merge-intervals/ -->
**Bài:** Merge Intervals
**Đề bài tóm tắt:** Cho danh sách các khoảng `[start, end]`, gộp tất cả các khoảng chồng lấn nhau và trả về danh sách các khoảng rời nhau phủ toàn bộ đầu vào.
**Problem (EN):** Given an array of intervals `[start, end]`, merge all overlapping intervals and return an array of non-overlapping intervals covering all input ranges.
**Gợi ý:**
- Nếu giữ nguyên thứ tự bất kỳ, mỗi khoảng phải so sánh với mọi khoảng khác — O(n²).
- Sort toàn bộ khoảng tăng dần theo `start`. Khi đó các khoảng có thể gộp với nhau chắc chắn nằm liền kề.
- Duyệt qua từng khoảng: so `start` hiện tại với `end` của khoảng cuối trong mảng kết quả — nếu `start ≤ lastEnd` thì mở rộng `lastEnd = Math.max(lastEnd, end)`, ngược lại thêm khoảng mới.
**Hints (EN):**
- Without ordering, each interval may need to be compared against every other interval — O(n²).
- Sort all intervals ascending by `start` so any mergeable intervals appear adjacent to one another.
- Scan once: compare the current `start` against the last merged interval's `end` — if `start ≤ lastEnd`, extend `lastEnd = Math.max(lastEnd, end)`; otherwise push a new interval.
**Lời giải:**
```ts
function merge(intervals: number[][]): number[][] {
  if (intervals.length <= 1) return intervals;
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [sorted[0].slice()];

  for (let i = 1; i < sorted.length; i++) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}
```
**Độ phức tạp:** Time O(n log n) (do bước sort), Space O(n) (chứa mảng kết quả và bản sao không mutate input)
**Trade-off & edge case:** Có thể sort in-place ngay trên `intervals` để giảm bộ nhớ phụ xuống O(log n) nếu được phép mutate input; trong code frontend/production nên copy mảng trước để tránh side effect. Lưu ý dùng `Math.max(last[1], end)` chứ không gán thẳng `end` vì khoảng sau có thể nằm trọn trong khoảng trước (`[1, 10]` và `[2, 5]`). Edge case: hai khoảng chạm mép (`[1, 4]` và `[4, 5]` → gộp thành `[1, 5]`); mảng chỉ 1 khoảng; đầu vào chưa sort.
**Trade-offs (EN):** Sorting `intervals` in place reduces auxiliary space to O(log n) if input mutation is allowed, whereas copying first prevents side effects in production frontend code. Always take `Math.max(last[1], end)` rather than assigning `end` directly, since a later interval can be fully nested (`[1, 10]` and `[2, 5]`). Edge cases: touching endpoints (`[1, 4]` and `[4, 5]` merge into `[1, 5]`); single interval; unsorted input.

---

### lc-0033
<!-- meta: difficulty=medium; pattern=binary-search; leetcode=https://leetcode.com/problems/search-in-rotated-sorted-array/ -->
**Bài:** Search in Rotated Sorted Array
**Đề bài tóm tắt:** Cho mảng tăng dần gồm các số phân biệt nhưng bị xoay tại một pivot chưa biết (ví dụ `[4,5,6,7,0,1,2]`), tìm index của `target` trong O(log n) hoặc trả về `-1`.
**Problem (EN):** Given a sorted array of distinct integers rotated at an unknown pivot (e.g., `[4,5,6,7,0,1,2]`), return the index of `target` in O(log n) time, or `-1` if not found.
**Gợi ý:**
- Duyệt tuyến tính tốn O(n) không đạt yêu cầu O(log n) — cần biến thể của Binary Search.
- Tính chất then chốt: khi chia mảng tại `mid`, **ít nhất một trong hai nửa** `[left..mid]` hoặc `[mid..right]` chắc chắn vẫn được sắp xếp tăng dần hoàn toàn.
- Kiểm tra `nums[left] <= nums[mid]` để biết nửa nào đã sort, rồi kiểm tra `target` có nằm trong khoảng giá trị của nửa đã sort đó hay không để loại bỏ hẳn nửa còn lại.
**Hints (EN):**
- A linear scan takes O(n) and misses the O(log n) requirement — you need modified Binary Search.
- Key invariant: splitting at `mid` guarantees that **at least one half** (`[left..mid]` or `[mid..right]`) is still strictly sorted.
- Check `nums[left] <= nums[mid]` to identify the sorted half, then test whether `target` lies inside that half's value range to discard the other half.
**Lời giải:**
```ts
function search(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;

    if (nums[left] <= nums[mid]) {
      if (nums[left] <= target && target < nums[mid]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[right]) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }

  return -1;
}
```
**Độ phức tạp:** Time O(log n), Space O(1)
**Trade-off & edge case:** Cách 2 là chạy 2 lần Binary Search (lần 1 tìm pivot nhỏ nhất, lần 2 binary search chuẩn trên nửa phù hợp) — cũng O(log n) và dễ tách nhỏ, nhưng one-pass gọn hơn và hay được chuộng trong phỏng vấn. Điểm cực dễ bug: phải viết `nums[left] <= nums[mid]` (có dấu `=`), vì khi chỉ còn 2 phần tử (`[3, 1]`, `target = 1`) thì `mid === left`; nếu thiếu dấu `=` sẽ rẽ nhầm nhánh. Edge case: mảng không bị xoay; mảng 1 hoặc 2 phần tử; `target` không tồn tại.
**Trade-offs (EN):** A two-pass alternative first finds the rotation pivot with binary search and then runs standard binary search on the right segment — also O(log n) and easy to decompose, though the single-pass approach is tighter and preferred in interviews. Common bug: `nums[left] <= nums[mid]` must be inclusive (`<=`), because on a 2-element subarray (`[3, 1]`, `target = 1`) `mid === left` and `<` branches the wrong way. Edge cases: unrotated array; 1- or 2-element arrays; `target` absent.

---
