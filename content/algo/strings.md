---
title: Strings
slug: strings
kind: algo
order: 2
description: Sliding window và xử lý string
updated: 2026-12-10
---

### lc-0003
<!-- meta: difficulty=medium; pattern=sliding-window; leetcode=https://leetcode.com/problems/longest-substring-without-repeating-characters/ -->
**Bài:** Longest Substring Without Repeating Characters
**Đề bài tóm tắt:** Cho string, tìm độ dài substring liên tiếp dài nhất không có ký tự lặp.
**Problem (EN):** Given a string, find the length of the longest contiguous substring without repeating characters.
**Gợi ý:**
- Brute force kiểm tra mọi substring — O(n²) hoặc tệ hơn.
- Sliding window: mở rộng con trỏ `right`; khi gặp ký tự đã có trong window hiện tại, co `left` lại cho đến khi hết trùng.
- Dùng Map lưu `ký tự → index gần nhất` để biết window có ký tự đó chưa và nhảy `left` thẳng tới vị trí cần, không co từng bước.
**Hints (EN):**
- Brute force checks every substring — O(n²) or worse.
- Sliding window: expand `right`; whenever you see a character already inside the current window, shrink `left` until the duplicate is removed.
- Use a Map storing `character → last seen index` to check if it lies inside the window and jump `left` directly instead of shrinking one step at a time.
**Lời giải:**
```ts
function lengthOfLongestSubstring(s: string): number {
  const lastIndex = new Map<string, number>();
  let left = 0;
  let maxLen = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (lastIndex.has(ch) && lastIndex.get(ch)! >= left) {
      left = lastIndex.get(ch)! + 1;
    }
    lastIndex.set(ch, right);
    maxLen = Math.max(maxLen, right - left + 1);
  }
  return maxLen;
}
```
**Độ phức tạp:** Time O(n) (amortized), Space O(min(n, bảng chữ cái))
**Trade-off & edge case:** Dùng Set + co `left` từng bước 1 cũng đạt O(n) amortized nhưng Map lưu index cho phép "nhảy" thẳng, code gọn hơn. Edge case: string rỗng → 0; tất cả ký tự giống nhau (`"aaaa"`) → 1; tất cả khác nhau → length cả string.
**Trade-offs (EN):** Using a Set and shrinking `left` one step at a time is also O(n) amortized, but storing last indices in a Map lets `left` jump directly and keeps the loop cleaner. Edge cases: empty string → `0`; all identical characters (`"aaaa"`) → `1`; all unique characters → full string length.

---

### lc-0242
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/valid-anagram/ -->
**Bài:** Valid Anagram
**Đề bài tóm tắt:** Cho hai string `s` và `t`, kiểm tra xem `t` có phải là anagram (cùng bộ ký tự và tần suất) của `s` hay không.
**Problem (EN):** Given two strings `s` and `t`, return `true` if `t` is an anagram of `s` (same characters with identical frequencies), and `false` otherwise.
**Gợi ý:**
- Nếu `s.length !== t.length` thì chắc chắn `false` ngay từ đầu.
- Cách nhanh để nghĩ là sort cả hai string rồi so sánh, tốn O(n log n).
- Muốn xuống O(n), đếm tần suất từng ký tự của `s` bằng HashMap (hoặc mảng 26 phần tử nếu chỉ có `a-z`), rồi trừ dần khi duyệt `t`.
**Hints (EN):**
- If `s.length !== t.length`, you can return `false` immediately.
- A straightforward approach is sorting both strings and comparing them in O(n log n).
- To reach O(n), count character frequencies in `s` using a HashMap (or a 26-element array for lowercase ASCII), then decrement while scanning `t`.
**Lời giải:**
```ts
function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const counts = new Map<string, number>();
  for (const ch of s) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  for (const ch of t) {
    const next = (counts.get(ch) ?? 0) - 1;
    if (next < 0) return false;
    counts.set(ch, next);
  }
  return true;
}
```
**Độ phức tạp:** Time O(n), Space O(k) với k là số ký tự phân biệt (O(1) nếu giới hạn 26 chữ cái thường ASCII)
**Trade-off & edge case:** Sort hai string (`O(n log n)`) ngắn gọn nhưng chậm hơn và tạo thêm bản sao string; dùng `Int32Array(26)` nhanh nhất cho `a-z`, còn `Map` linh hoạt hơn khi interviewer hỏi follow-up về Unicode (ký tự tiếng Việt, emoji — lưu ý dùng `for...of` để duyệt đúng code point thay vì UTF-16 code unit). Edge case: hai string rỗng → `true`; độ dài khác nhau → `false`; cùng bộ ký tự nhưng khác tần suất (`"aacc"` vs `"ccac"`).
**Trade-offs (EN):** Sorting both strings (`O(n log n)`) is concise but slower and allocates extra strings; a fixed `Int32Array(26)` is fastest for lowercase `a-z`, while `Map` handles the common Unicode follow-up (iterating with `for...of` properly handles full code points rather than UTF-16 code units). Edge cases: two empty strings → `true`; different lengths → `false`; same character set with different counts (`"aacc"` vs `"ccac"`).

---

### lc-0049
<!-- meta: difficulty=medium; pattern=hashmap; leetcode=https://leetcode.com/problems/group-anagrams/ -->
**Bài:** Group Anagrams
**Đề bài tóm tắt:** Cho mảng các string (chữ cái thường `a-z`), gom các string là anagram của nhau vào cùng một nhóm.
**Problem (EN):** Given an array of lowercase English strings, group all strings that are anagrams of each other together.
**Gợi ý:**
- Hai string là anagram khi chúng có cùng một "chữ ký" (canonical key) — dùng chữ ký đó làm key cho HashMap để gom nhóm.
- Chữ ký đơn giản nhất là sort ký tự của mỗi string: O(n * k log k) với k là độ dài trung bình.
- Để bỏ log k và đạt O(n * k), dùng mảng đếm 26 chữ cái làm chữ ký (nhớ có dấu phân cách như `#` khi nối thành string key để tránh đụng độ).
**Hints (EN):**
- Two strings are anagrams iff they share the same canonical key — use that key in a HashMap to bucket them.
- The simplest key is each string's sorted characters, taking O(n * k log k) where k is the average string length.
- To drop the log k factor and reach O(n * k), build a 26-letter frequency signature (use a delimiter like `#` when joining so counts never collide).
**Lời giải:**
```ts
function groupAnagrams(strs: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const s of strs) {
    const freq = new Array<number>(26).fill(0);
    for (let i = 0; i < s.length; i++) {
      freq[s.charCodeAt(i) - 97]++;
    }
    const key = freq.join("#");
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(s);
    } else {
      groups.set(key, [s]);
    }
  }
  return Array.from(groups.values());
}
```
**Độ phức tạp:** Time O(n * k) (n số string, k độ dài tối đa mỗi string), Space O(n * k)
**Trade-off & edge case:** Cách sort từng string (`s.split("").sort().join("")`) tốn O(n * k log k) nhưng dễ viết và hoạt động luôn với Unicode bất kỳ; cách đếm 26 ký tự tối ưu về tiệm cận O(n * k) khi `k` lớn và bảng chữ cái cố định. Nhớ nối bằng `#` vì `[1, 11]` và `[11, 1]` sẽ trùng nhau nếu nối trống. Edge case: mảng chứa nhiều string rỗng (`["", ""]` → `[["", ""]]`); mảng 1 phần tử; không có cặp anagram nào.
**Trade-offs (EN):** Sorting each string (`s.split("").sort().join("")`) takes O(n * k log k) but is trivial to write and works for arbitrary Unicode; the 26-count signature achieves optimal O(n * k) when `k` is large and the alphabet is fixed. Always delimit joined counts (e.g., `#`) so `[1, 11]` and `[11, 1]` do not collide. Edge cases: multiple empty strings (`["", ""]` → `[["", ""]]`); single-element input; no anagrams at all.

---
