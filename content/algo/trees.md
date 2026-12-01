---
title: Trees
slug: trees
kind: algo
order: 6
description: Traversal cây — BFS/DFS cơ bản
updated: 2026-12-01
---

### lc-0102
<!-- meta: difficulty=medium; pattern=bfs; leetcode=https://leetcode.com/problems/binary-tree-level-order-traversal/ -->
**Bài:** Binary Tree Level Order Traversal
**Đề bài tóm tắt:** Cho root của binary tree, trả về list các list — mỗi list là giá trị node ở từng level, từ trên xuống, trái sang phải.
**Gợi ý:**
- Bài toán điển hình của BFS — dùng queue.
- Điểm khó là tách "ranh giới" giữa các level: ghi lại kích thước queue tại đầu mỗi lượt, xử lý đúng số đó rồi mới đẩy con cái vào queue cho level sau.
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

---
