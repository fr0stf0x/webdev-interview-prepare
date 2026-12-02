---
title: Linked List
slug: linked-lists
kind: algo
order: 4
description: Traversal, đảo ngược, con trỏ trên linked list
updated: 2026-12-01
---

### lc-0206
<!-- meta: difficulty=easy; pattern=linked-list; leetcode=https://leetcode.com/problems/reverse-linked-list/ -->
**Bài:** Reverse Linked List
**Đề bài tóm tắt:** Đảo ngược 1 singly linked list, trả về head mới.
**Problem (EN):** Reverse a singly linked list and return the new head.
**Gợi ý:**
- Nghĩ đệ quy trước cho dễ hình dung: `reverse(rest)` rồi gắn ngược node hiện tại vào cuối.
- Sau đó tìm cách làm iterative với 3 con trỏ `prev / curr / next` để không tốn O(n) stack — đây là câu trả lời "tối ưu" khi được hỏi thêm.
**Hints (EN):**
- Think recursively first to build intuition: `reverse(rest)` and attach the current node to the tail.
- Then convert it to an iterative solution with three pointers (`prev`, `curr`, `next`) to avoid O(n) call-stack space — the optimal answer interviewers expect.
**Lời giải:**
```ts
class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let curr = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Bản đệ quy (`reverse(head.next)` rồi gắn ngược) cũng O(n) time nhưng O(n) space do call stack, có thể overflow với list rất dài — iterative là câu trả lời chuẩn cho interview senior. Edge case: list rỗng (`head = null`), list chỉ 1 node.
**Trade-offs (EN):** The recursive version (`reverse(head.next)` then relink) also runs in O(n) time but uses O(n) call-stack space and risks stack overflow on very long lists — iterative is the standard answer for senior interviews. Edge cases: empty list (`head = null`) and single-node list.

---
