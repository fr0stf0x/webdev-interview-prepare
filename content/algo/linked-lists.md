---
title: Linked List
slug: linked-lists
kind: algo
order: 4
description: Traversal, đảo ngược, con trỏ trên linked list
updated: 2026-12-10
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

### lc-0141
<!-- meta: difficulty=easy; pattern=fast-slow-pointers; leetcode=https://leetcode.com/problems/linked-list-cycle/ -->
**Bài:** Linked List Cycle
**Đề bài tóm tắt:** Cho `head` của một singly linked list, xác định xem danh sách có chứa chu trình (cycle) hay không.
**Problem (EN):** Given the `head` of a singly linked list, determine whether the list contains a cycle.
**Gợi ý:**
- Cách dễ nhất là dùng `Set` lưu các node đã đi qua: nếu gặp lại node đã có trong `Set` thì có cycle — Time O(n), Space O(n).
- Để đạt Space O(1), tưởng tượng hai vận động viên chạy trên đường tròn với tốc độ khác nhau: người nhanh hơn chắc chắn sẽ bắt kịp người chậm.
- Dùng hai con trỏ `slow` (tiến 1 bước) và `fast` (tiến 2 bước): nếu có cycle chúng sẽ gặp nhau; nếu `fast` chạm `null` thì không có cycle.
**Hints (EN):**
- The simplest approach stores visited nodes in a `Set`: seeing a node twice means a cycle — O(n) time and O(n) space.
- To achieve O(1) space, imagine two runners moving at different speeds on a circular track: the faster one is guaranteed to lap the slower one.
- Use two pointers `slow` (1 step) and `fast` (2 steps): if there is a cycle they will meet; if `fast` reaches `null`, there is no cycle.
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

function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Dùng `Set<ListNode>` rất dễ hiểu và cũng mở rộng trực tiếp ra tìm node bắt đầu cycle, nhưng tốn O(n) bộ nhớ. Thuật toán Floyd (Tortoise & Hare) đạt O(1) space và là đáp án chuẩn trong phỏng vấn (lưu ý so sánh tham chiếu node `slow === fast`, không so sánh `.val` vì các node khác nhau có thể trùng giá trị). Edge case: `head = null`; list 1 node trỏ `null` vs 1 node tự trỏ chính nó; cycle bắt đầu ngay tại `head`.
**Trade-offs (EN):** A `Set<ListNode>` is straightforward and immediately identifies the cycle entry node, at the cost of O(n) memory. Floyd's Tortoise and Hare achieves O(1) space and is the expected interview answer (compare node references `slow === fast`, never `.val`, since distinct nodes can share values). Edge cases: `head = null`; single node pointing to `null` vs pointing to itself; cycle starting right at `head`.

---
