---
title: Graphs
slug: graphs
kind: algo
order: 7
description: Graph BFS/DFS cơ bản trên grid
updated: 2026-12-01
---

### lc-0200
<!-- meta: difficulty=medium; pattern=graph-bfs-dfs; leetcode=https://leetcode.com/problems/number-of-islands/ -->
**Bài:** Number of Islands
**Đề bài tóm tắt:** Grid 2D gồm `'1'` (đất) và `'0'` (nước), đếm số "island" — các vùng đất liền kề theo 4 hướng (lên/xuống/trái/phải).
**Problem (EN):** Given a 2D grid of `'1'`s (land) and `'0'`s (water), count the number of islands formed by 4-directionally adjacent land cells (up, down, left, right).
**Gợi ý:**
- Với mỗi ô đất chưa thăm, nó là điểm bắt đầu của 1 island mới.
- Từ đó lan ra (flood fill) đánh dấu toàn bộ đất liền kề đã thăm để không đếm lại.
- DFS (đệ quy hoặc stack) hoặc BFS (queue) đều hợp lệ — chọn 1 và giải thích được là đủ.
**Hints (EN):**
- Every unvisited land cell marks the discovery of a new island.
- Flood-fill outward from that cell to mark all connected land as visited so it is not counted again.
- Either DFS (recursive or explicit stack) or BFS (queue) works — pick one and explain it clearly.
**Lời giải:**
```ts
function numIslands(grid: string[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  let count = 0;

  function dfs(r: number, c: number): void {
    if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] !== '1') return;
    grid[r][c] = '0';
    dfs(r + 1, c);
    dfs(r - 1, c);
    dfs(r, c + 1);
    dfs(r, c - 1);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '1') {
        count++;
        dfs(r, c);
      }
    }
  }
  return count;
}
```
**Độ phức tạp:** Time O(rows × cols), Space O(rows × cols) worst case (recursion stack nếu toàn grid là 1 island dài ngoằn)
**Trade-off & edge case:** DFS đệ quy ngắn gọn nhưng có thể stack overflow với grid lớn/island dài; BFS (queue) hoặc DFS iterative (stack tự quản) an toàn hơn cho input lớn. Nếu không được phép mutate input, cần `visited` Set riêng → tốn thêm O(rows×cols) space. Edge case: grid rỗng; grid toàn `'0'` → 0.
**Trade-offs (EN):** Recursive DFS is concise but can overflow the call stack on large grids or long winding islands; BFS (queue) or iterative DFS (explicit stack) is safer for large inputs. If mutating the input grid is not allowed, maintain a separate `visited` matrix/set at an extra O(rows × cols) space cost. Edge cases: empty grid; grid of all `'0'`s → `0`.

---
