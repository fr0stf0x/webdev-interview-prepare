---
title: Arrays & Hashing
slug: arrays-hashing
kind: algo
order: 1
description: Các bài dùng array và hashmap - pattern nền tảng hay gặp nhất
updated: 2026-12-01
---

### lc-0001
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/two-sum/ -->
**Bài:** Two Sum
**Đề bài tóm tắt:** Cho array số nguyên `nums` và số `target`, trả về index của 2 phần tử cộng lại bằng `target`.
**Gợi ý:**
- Thử brute force O(n²) trước để hiểu đề: duyệt 2 vòng so sánh từng cặp.
- Có thể lưu lại những số đã thấy cùng index của nó để tra cứu nhanh hơn không?
- Dùng hashmap lưu `value -> index`, với mỗi số kiểm tra `target - num` đã có trong map chưa.
**Lời giải:**
```ts
function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) return [seen.get(complement)!, i];
    seen.set(nums[i], i);
  }
  return [];
}
```
**Độ phức tạp:** Time O(n), Space O(n)
**Trade-off & edge case:** Giả định luôn có đúng 1 nghiệm; nếu không có nghiệm cần quyết định trả về gì (ở đây trả về array rỗng). Không dùng lại cùng 1 phần tử 2 lần vì ta kiểm tra `seen` trước khi set index hiện tại.

---

### lc-0242
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/valid-anagram/ -->
**Bài:** Valid Anagram
**Đề bài tóm tắt:** Kiểm tra 2 chuỗi `s` và `t` có phải là anagram của nhau không (cùng tập ký tự, cùng số lượng mỗi ký tự).
**Gợi ý:**
- Nếu độ dài khác nhau thì chắc chắn không phải anagram — kiểm tra sớm để loại trường hợp.
- Có thể đếm tần suất từng ký tự của `s` rồi trừ dần theo `t`?
- Dùng 1 object/array đếm tần suất ký tự (26 chữ cái) thay vì sort để đạt O(n) thay vì O(n log n).
**Lời giải:**
```ts
function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const count = new Map<string, number>();
  for (const ch of s) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const ch of t) {
    const c = count.get(ch) ?? 0;
    if (c === 0) return false;
    count.set(ch, c - 1);
  }
  return true;
}
```
**Độ phức tạp:** Time O(n), Space O(1) (bảng chữ cái cố định) hoặc O(k) với k ký tự khác nhau.
**Trade-off & edge case:** Cân nhắc Unicode/ký tự có dấu nếu input không chỉ là a-z; chuỗi rỗng ("", "") là anagram hợp lệ.

---
