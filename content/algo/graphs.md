---
title: Graphs
slug: graphs
kind: algo
order: 7
description: Graph BFS/DFS cơ bản trên grid
updated: 2026-12-10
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

### lc-0207
<!-- meta: difficulty=medium; pattern=topological-sort; leetcode=https://leetcode.com/problems/course-schedule/ -->
**Bài:** Course Schedule
**Đề bài tóm tắt:** Có `numCourses` môn học (`0..numCourses-1`) và danh sách điều kiện tiên quyết `[a, b]` (phải học `b` trước khi học `a`). Kiểm tra xem có thể hoàn thành tất cả các môn hay không.
**Problem (EN):** Given `numCourses` labeled `0..numCourses-1` and prerequisite pairs `[a, b]` (you must take `b` before `a`), return `true` if you can finish all courses.
**Gợi ý:**
- Mô hình hóa thành đồ thị có hướng: cạnh `b → a` nghĩa là `a` phụ thuộc vào `b`. Không thể học hết các môn khi và chỉ khi đồ thị có chu trình (cycle).
- Nghĩ đến Topological Sort (thuật toán Kahn dùng BFS): các môn có `indegree === 0` (không phụ thuộc môn nào) luôn học được trước.
- Đẩy các môn `indegree === 0` vào queue, mỗi lần học xong 1 môn thì giảm `indegree` của các môn phụ thuộc nó; nếu cuối cùng số môn đã học bằng `numCourses` thì không có cycle.
**Hints (EN):**
- Model this as a directed graph where edge `b → a` means `a` depends on `b`. Finishing all courses is possible iff the graph has no cycle.
- Use Kahn's Topological Sort (BFS): courses with `indegree === 0` have no unmet prerequisites and can be taken immediately.
- Push all `indegree === 0` nodes into a queue; popping a course decrements its dependents' indegrees, enqueuing any that reach `0`. You can finish iff visited count equals `numCourses`.
**Lời giải:**
```ts
function canFinish(numCourses: number, prerequisites: number[][]): boolean {
  const graph: number[][] = Array.from({ length: numCourses }, () => []);
  const indegree = new Array<number>(numCourses).fill(0);

  for (const [course, pre] of prerequisites) {
    graph[pre].push(course);
    indegree[course]++;
  }

  const queue: number[] = [];
  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) queue.push(i);
  }

  let visited = 0;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    visited++;
    for (const next of graph[curr]) {
      indegree[next]--;
      if (indegree[next] === 0) queue.push(next);
    }
  }

  return visited === numCourses;
}
```
**Độ phức tạp:** Time O(V + E), Space O(V + E) (V = `numCourses`, E = `prerequisites.length`)
**Trade-off & edge case:** Cách 2 là DFS 3 trạng thái (`0 = chưa thăm`, `1 = đang trên stack đệ quy`, `2 = đã xong`) — cùng O(V + E), phát hiện cycle sớm ngay khi gặp node trạng thái `1`, nhưng dễ gặp recursion limit nếu đồ thị rất sâu. Kahn BFS không dùng đệ quy, dùng con trỏ `head` tránh `queue.shift()` O(n), và mở rộng thẳng sang bài Course Schedule II (trả thứ tự học — tương tự resolver phụ thuộc trong bundler/task runner). Edge case: `prerequisites = []` → `true`; tự phụ thuộc `[0, 0]` → `false`; đồ thị gồm nhiều thành phần rời rạc.
**Trade-offs (EN):** A 3-state DFS (`0 = unvisited`, `1 = visiting on current path`, `2 = done`) also runs in O(V + E) and exits early on a back-edge, but risks deep recursion. Kahn's BFS is iterative, uses a `head` pointer to avoid O(n) `queue.shift()`, and extends directly to Course Schedule II (returning a valid build/execution order, just like module bundlers and task runners). Edge cases: empty `prerequisites` → `true`; self-dependency `[0, 0]` → `false`; disconnected graph components.

---
