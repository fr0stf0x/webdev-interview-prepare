---
title: Strings
slug: strings
kind: algo
order: 2
description: Sliding window và xử lý string
updated: 2026-12-01
---

### lc-0003
<!-- meta: difficulty=medium; pattern=sliding-window; leetcode=https://leetcode.com/problems/longest-substring-without-repeating-characters/ -->
**Bài:** Longest Substring Without Repeating Characters
**Đề bài tóm tắt:** Cho string, tìm độ dài substring liên tiếp dài nhất không có ký tự lặp.
**Gợi ý:**
- Brute force kiểm tra mọi substring — O(n²) hoặc tệ hơn.
- Sliding window: mở rộng con trỏ `right`; khi gặp ký tự đã có trong window hiện tại, co `left` lại cho đến khi hết trùng.
- Dùng Map lưu `ký tự → index gần nhất` để biết window có ký tự đó chưa và nhảy `left` thẳng tới vị trí cần, không co từng bước.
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

---
