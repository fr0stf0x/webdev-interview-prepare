---
title: Trees
slug: trees
kind: algo
order: 6
description: Traversal cây — BFS/DFS cơ bản
updated: 2026-12-10
---

### lc-0102
<!-- meta: difficulty=medium; pattern=bfs; leetcode=https://leetcode.com/problems/binary-tree-level-order-traversal/ -->
**Bài:** Binary Tree Level Order Traversal
**Đề bài tóm tắt:** Cho root của binary tree, trả về list các list — mỗi list là giá trị node ở từng level, từ trên xuống, trái sang phải.
**Problem (EN):** Given the root of a binary tree, return the level-order traversal of its node values as an array of arrays, top to bottom and left to right.
**Gợi ý:**
- Bài toán điển hình của BFS — dùng queue.
- Điểm khó là tách "ranh giới" giữa các level: ghi lại kích thước queue tại đầu mỗi lượt, xử lý đúng số đó rồi mới đẩy con cái vào queue cho level sau.
**Hints (EN):**
- A textbook BFS problem — use a queue.
- The key detail is tracking level boundaries: snapshot the queue size at the start of each level (or collect children into a `nextQueue`) so you process exactly one level at a time.
**Lời giải:**
```ts
class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function levelOrder(root: TreeNode | null): number[][] {
  if (!root) return [];
  const result: number[][] = [];
  let queue: TreeNode[] = [root];
  while (queue.length) {
    const level: number[] = [];
    const nextQueue: TreeNode[] = [];
    for (const node of queue) {
      level.push(node.val);
      if (node.left) nextQueue.push(node.left);
      if (node.right) nextQueue.push(node.right);
    }
    result.push(level);
    queue = nextQueue;
  }
  return result;
}
```
**Độ phức tạp:** Time O(n) (mỗi node ghé 1 lần), Space O(n) (worst case 1 level chứa gần hết node)
**Trade-off & edge case:** Có thể làm DFS + truyền `depth` xuống, push value vào `result[depth]` — cũng O(n) nhưng kém tự nhiên hơn BFS cho bài toán "theo level". Edge case: `root = null` → `[]`; tree chỉ 1 node; tree lệch hẳn 1 bên (mỗi level chỉ 1 node, giống linked list).
**Trade-offs (EN):** DFS with a `depth` parameter pushing values into `result[depth]` also runs in O(n), but BFS is more natural for level-by-level traversal. Edge cases: `root = null` → `[]`; single-node tree; completely skewed tree (one node per level, effectively a linked list).

---

### lc-0098
<!-- meta: difficulty=medium; pattern=tree-dfs; leetcode=https://leetcode.com/problems/validate-binary-search-tree/ -->
**Bài:** Validate Binary Search Tree
**Đề bài tóm tắt:** Cho `root` của một binary tree, kiểm tra xem cây có phải là Binary Search Tree (BST) hợp lệ hay không (mọi node nhánh trái nhỏ hơn hẳn node hiện tại, mọi node nhánh phải lớn hơn hẳn).
**Problem (EN):** Given the `root` of a binary tree, determine whether it is a valid Binary Search Tree (every node in the left subtree is strictly smaller, and every node in the right subtree is strictly greater).
**Gợi ý:**
- Cạm bẫy kinh điển: chỉ so sánh `node.left.val < node.val < node.right.val` là **sai**, vì một node sâu trong nhánh phải của nhánh trái vẫn có thể lớn hơn `root`.
- Mỗi node phải thỏa một khoảng hợp lệ `(min, max)` kế thừa từ toàn bộ tổ tiên phía trên nó.
- Khi đi sang nhánh trái, cập nhật cận trên `max = node.val`; khi đi sang nhánh phải, cập nhật cận dưới `min = node.val`.
**Hints (EN):**
- Classic trap: checking only `node.left.val < node.val < node.right.val` is **wrong**, because a node deep in the right subtree of a left child could still exceed `root`.
- Every node must satisfy a valid range `(min, max)` inherited from all of its ancestors.
- Going left tightens the upper bound to `max = node.val`; going right tightens the lower bound to `min = node.val`.
**Lời giải:**
```ts
class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function isValidBST(root: TreeNode | null): boolean {
  function validate(node: TreeNode | null, min: number, max: number): boolean {
    if (!node) return true;
    if (node.val <= min || node.val >= max) return false;
    return (
      validate(node.left, min, node.val) &&
      validate(node.right, node.val, max)
    );
  }
  return validate(root, -Infinity, Infinity);
}
```
**Độ phức tạp:** Time O(n), Space O(h) với `h` là chiều cao cây (O(log n) nếu cây cân bằng, O(n) nếu cây lệch)
**Trade-off & edge case:** Cách 2 là duyệt In-order (trái → gốc → phải) rồi kiểm tra dãy giá trị có tăng dần nghiêm ngặt hay không — cũng O(n) time, O(h) space (iterative stack tránh rủi ro tràn call stack với cây rất sâu). Dùng `-Infinity` / `Infinity` giúp xử lý đúng giá trị biên `±2^31` mà không sợ tràn số. Edge case: node trùng giá trị (phải trả `false`, chú ý dấu `<=` và `>=`); cây chỉ có 1 node có giá trị `-2^31` hoặc `2^31 - 1`; cây rỗng → `true`.
**Trade-offs (EN):** An alternative is in-order traversal (left → root → right) verifying that values are strictly increasing — also O(n) time and O(h) space (and an iterative stack avoids call-stack overflow on deep skewed trees). Using `-Infinity` and `Infinity` cleanly handles `±2^31` boundary values. Edge cases: duplicate values (must return `false`, hence `<=` and `>=`); single-node tree holding `-2^31` or `2^31 - 1`; empty tree → `true`.

---
