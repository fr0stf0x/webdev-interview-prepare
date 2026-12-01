---
title: Frontend
slug: frontend
kind: interview
order: 2
description: JS/TS, React chuyên sâu, CSS/HTML, performance, a11y, testing, state management
updated: 2026-12-01
---

# 2. Frontend (JavaScript/TypeScript, React chuyên sâu, CSS/HTML, Performance, Accessibility, Testing, State Management)

> Câu trả lời ở mức Senior: phân tích sâu, trade-off, ví dụ code, và câu hỏi follow-up interviewer hay hỏi tiếp.

### fe-001
<!-- meta: level=senior; tags=javascript,event-loop,async -->
**VI:** Giải thích Event Loop trong JavaScript. Thứ tự thực thi giữa `microtask` (Promise) và `macrotask` (setTimeout)?
**EN:** Explain the JavaScript Event Loop. What's the execution order between microtasks and macrotasks?

**Trả lời chi tiết:**
- Call stack chạy hết sync code hiện tại trước (run-to-completion — JS không bao giờ ngắt giữa 1 đoạn sync code để chạy việc khác). Khi call stack rỗng, event loop kiểm tra: **chạy hết toàn bộ microtask queue trước**, rồi mới lấy **đúng 1 task** từ macrotask queue, rồi lại chạy hết microtask queue mới sinh ra, rồi mới quay lại macrotask tiếp theo — lặp lại.
- **Microtask**: `Promise.then/catch/finally`, `queueMicrotask()`, (trong Node) `process.nextTick` chạy **trước cả Promise microtask khác**.
- **Macrotask**: `setTimeout`, `setInterval`, I/O callback, `MessageChannel`, UI render (trong browser, render thường xảy ra giữa các macrotask).
- Ví dụ kinh điển:
  ```js
  console.log('1');
  setTimeout(() => console.log('2'), 0);
  Promise.resolve().then(() => console.log('3'));
  console.log('4');
  // Output: 1, 4, 3, 2
  ```
  Giải thích: `1`, `4` chạy sync ngay. Sau khi call stack rỗng, microtask (`3`) chạy trước, dù `setTimeout(..., 0)` được đăng ký trước — vì toàn bộ microtask queue luôn được xử lý hết trước khi lấy 1 macrotask kế tiếp, bất kể thứ tự đăng ký.
- **Hệ quả thực tế hay bị hỏi**: nếu 1 chuỗi `Promise.then` liên tục tự tạo thêm microtask mới (recursive), nó có thể **starve** (chặn đói) macrotask queue mãi — UI sẽ không bao giờ có cơ hội render hoặc xử lý `setTimeout` vì microtask queue không bao giờ rỗng.
- **`process.nextTick` vs `Promise` trong Node.js**: `nextTick` queue được xử lý hết trước microtask queue của Promise ở mỗi "lượt" — thường dùng nội bộ bởi Node core, không nên lạm dụng trong code app vì dễ gây tương tự starvation.

**Detailed answer (EN):**
- The call stack runs all current synchronous code to completion first (run-to-completion — JS never preempts a synchronous execution block to run something else). Once the call stack is empty, the event loop **drains the entire microtask queue first**, then dequeues **exactly one task** from the macrotask queue, then drains any newly queued microtasks again before picking the next macrotask, repeating this cycle continuously.
- **Microtasks**: `Promise.then`/`catch`/`finally`, `queueMicrotask()`, and (in Node.js) `process.nextTick`, which runs **even before other Promise microtasks**.
- **Macrotasks**: `setTimeout`, `setInterval`, I/O callbacks, `MessageChannel`, and UI rendering (in browsers, rendering typically happens between macrotasks).
- Classic example:
  ```js
  console.log('1');
  setTimeout(() => console.log('2'), 0);
  Promise.resolve().then(() => console.log('3'));
  console.log('4');
  // Output: 1, 4, 3, 2
  ```
  Explanation: `1` and `4` run synchronously right away. Once the call stack empties, the microtask (`3`) executes first even though `setTimeout(..., 0)` was registered earlier — the entire microtask queue is always drained before the next macrotask is picked, regardless of registration order.
- **Common real-world pitfall**: if a `Promise.then` chain recursively schedules new microtasks indefinitely, it can **starve** the macrotask queue — the browser UI will never get a chance to repaint and `setTimeout` callbacks will never fire because the microtask queue never empties.
- **`process.nextTick` vs `Promise` in Node.js**: the `nextTick` queue is completely drained before the Promise microtask queue on each turn. It is primarily intended for Node core internals and should be used sparingly in application code since it carries the same starvation risk.

**Follow-up:**

#### fu-1
**VI:** `async/await` ảnh hưởng thế nào tới Event Loop — nó có tạo ra macrotask mới không, và đoạn code trước `await` đầu tiên chạy khi nào?
**EN:** How does `async/await` interact with the Event Loop — does it create a new macrotask, and when does code before the first `await` run?

**Trả lời:**
- Mọi câu lệnh trong hàm `async` **trước biểu thức `await` đầu tiên** đều chạy **đồng bộ (synchronously)** ngay lúc hàm được gọi, nằm trên call stack hiện tại giống hàm thường.
- Khi gặp `await expr`, JS đánh giá `expr`, bọc kết quả qua `Promise.resolve(expr)` (kể cả khi `expr` là giá trị primitive như `await 42`), rồi tạm dừng hàm và trả quyền điều khiển về cho caller.
- Phần continuation phía sau `await` được lên lịch vào **microtask queue** khi Promise settle — hoàn toàn **không tạo macrotask mới**; bản chất nó tương đương `.then()` với cú pháp dễ đọc hơn.
- Nhờ giữ khung thực thi async, engine hiện đại hỗ trợ **async stack traces** tốt hơn `.then()` lồng nhau, đồng thời `try/catch` bắt được cả lỗi sync trước `await` lẫn rejection của Promise được `await`.

**Answer (EN):**
- Every statement inside an `async` function **before the first `await`** runs **synchronously** on the current call stack the moment the function is invoked, just like a regular function.
- At `await expr`, JavaScript evaluates `expr`, normalizes it through `Promise.resolve(expr)` (even for primitives like `await 42`), suspends execution, and immediately returns a pending Promise to the caller.
- The remainder of the function after `await` is queued as a **microtask** once the awaited Promise settles — it **never creates a new macrotask**, operating on the exact same queue as `.then()`.
- Compared to nested `.then()` chains, `async/await` lets JS engines preserve cleaner **async stack traces** and allows a single `try/catch` block to catch both synchronous throws and rejected Promises.

#### fu-2
**VI:** `requestAnimationFrame` (`rAF`) và `requestIdleCallback` nằm ở đâu trong chu kỳ Event Loop của browser so với microtask và `setTimeout`?
**EN:** Where do `requestAnimationFrame` (`rAF`) and `requestIdleCallback` fit in the browser Event Loop compared to microtasks and `setTimeout`?

**Trả lời:**
- Browser không render sau mọi macrotask mà thường gom theo tần số màn hình (ví dụ mỗi ~16.6ms ở 60Hz); khi đến lượt cập nhật frame, browser chạy toàn bộ callback `rAF` **ngay trước bước Style → Layout → Paint**.
- Microtask queue vẫn được drain **sau mỗi `rAF` callback** trước khi browser thực sự paint, nên nếu tạo vòng lặp microtask vô hạn trong `rAF` sẽ chặn đứng frame đó.
- `setTimeout(..., 0)` chỉ đẩy callback vào macrotask queue (có thể bị clamp tối thiểu `4ms` khi lồng >5 cấp hoặc bị throttle ở background tab), không đồng bộ với vsync nên dễ gây giật khung (jank) nếu dùng cho animation.
- `requestIdleCallback` chạy **sau khi frame đã paint xong** nếu vẫn còn thời gian rảnh trước frame kế tiếp — phù hợp cho việc ưu tiên thấp như gửi telemetry hay pre-warm cache, và nên truyền `timeout` dự phòng để tránh bị hoãn vô hạn.

**Answer (EN):**
- Browsers do not repaint after every macrotask; instead they align rendering with the display refresh rate (~16.6ms at 60Hz) and execute queued `rAF` callbacks **right before the Style → Layout → Paint pipeline**.
- The microtask queue is still drained **after each `rAF` callback** prior to painting, meaning an infinite microtask chain scheduled inside `rAF` will still block the frame.
- `setTimeout(..., 0)` schedules a regular macrotask unaligned with vsync (and is subject to 4ms nesting clamps and background-tab throttling), which makes it prone to dropped frames and visual jank for animations.
- `requestIdleCallback` fires **after paint** only when spare frame budget remains — ideal for low-priority work like analytics batching or cache warming, ideally with a fallback `timeout` so tasks aren't starved indefinitely.

#### fu-3
**VI:** Khi phải xử lý tác vụ CPU nặng trên frontend (ví dụ parse/filter 100.000 dòng) mà không làm treo UI hay tụt INP, bạn chia nhỏ hoặc tách khỏi Event Loop bằng cách nào?
**EN:** How do you handle heavy CPU work on the frontend (e.g., parsing or filtering 100k rows) without freezing the UI or hurting INP?

**Trả lời:**
- **Offload sang Web Worker** là lựa chọn ưu tiên cho tác vụ thuần tính toán (parse JSON/CSV lớn, tìm kiếm full-text, xử lý ảnh) vì Worker chạy trên OS thread riêng, hoàn toàn không chặn main thread; dùng Transferable Objects (`ArrayBuffer`) để tránh chi phí copy dữ liệu.
- Nếu bắt buộc chạy trên main thread (cần truy cập DOM hoặc shared JS object), hãy **chia nhỏ theo chunk** (ví dụ mỗi chunk giữ dưới ~16–50ms) và nhường lại Event Loop giữa các chunk để browser xử lý user input và repaint.
- Để yield lại main thread, ưu tiên `await scheduler.yield()` (API hiện đại giữ độ ưu tiên continuation cao hơn task mới) và fallback về `MessageChannel` hoặc `setTimeout(..., 0)` (không dùng `Promise.resolve()` vì microtask không nhường quyền cho input/render).
- Trong React 18+, kết hợp `startTransition` cho các state update nặng (filter list lớn) để Fiber có thể tạm ngắt render ưu tiên thấp ngay khi người dùng gõ phím tiếp.

**Answer (EN):**
- **Offload pure computation to a Web Worker** whenever possible (large CSV/JSON parsing, client-side indexing, image transforms) since Workers run on a separate OS thread; pass `ArrayBuffer` via Transferable Objects to avoid structured-clone overhead.
- When work must stay on the main thread (DOM access or shared in-memory objects), **time-slice it into small chunks** (keeping each slice under ~16–50ms) and yield back to the Event Loop between chunks so user input and painting stay responsive.
- Prefer `await scheduler.yield()` to yield cleanly while preserving continuation priority, falling back to `MessageChannel` or `setTimeout(..., 0)` — never `Promise.resolve()`, because microtasks drain before input handling or paint.
- Inside React 18+, wrap non-urgent state updates in `startTransition` so Fiber can interrupt expensive re-renders the instant higher-priority typing or click events arrive.

---

### fe-002
<!-- meta: level=senior; tags=typescript -->
**VI:** So sánh TypeScript `interface` và `type`. Khi nào nên dùng cái nào?
**EN:** Compare TypeScript `interface` vs `type`. When should you use each?

**Trả lời chi tiết:**
- **Declaration merging**: `interface` cùng tên được định nghĩa nhiều lần sẽ tự động merge lại thành 1 (rất hữu ích khi extend type của thư viện bên thứ 3, ví dụ augment `Express.Request` để thêm field `user` sau khi middleware auth gắn vào). `type` không hỗ trợ — khai báo `type` trùng tên là lỗi compile ngay.
  ```ts
  interface Request { body: any }
  interface Request { user?: User } // merge OK — Request giờ có cả 2 field
  ```
- **Union, intersection, mapped type, conditional type, tuple**: chỉ `type` làm được trực tiếp và linh hoạt — `type Status = 'idle' | 'loading' | 'error'`, `type Partial2<T> = { [K in keyof T]?: T[K] }`, `type ReturnOf<F> = F extends (...a:any)=>infer R ? R : never`. `interface` chỉ mô tả được "object shape" (và function/class contract qua `implements`), không thể biểu diễn union trực tiếp.
- **Extend**: cả 2 đều extend được nhưng cú pháp khác — `interface B extends A {}` vs `type B = A & { extra: string }`. Với intersection phức tạp nhiều type, `type &` đôi khi tạo ra type "không giải quyết được" (hiển thị intersection thô trong hover IDE) trong khi `interface extends` luôn flatten rõ ràng — 1 lý do TS team khuyên dùng `interface` cho object shape đơn giản vì hiệu năng compiler tốt hơn 1 chút và error message rõ hơn.
- **Convention phổ biến trong team Senior**: dùng `interface` cho **object/class contract có thể mở rộng** (props của component, model data, API response shape — nhất là khi public cho module khác import và có thể cần augment) — dùng `type` cho **union, primitive alias, tuple, mapped/conditional type, hoặc kết hợp nhiều type phức tạp**.
- **Trong React/TypeScript thực tế**: `interface Props { title: string; onClose: () => void }` cho component props là chuẩn phổ biến; `type Variant = 'primary' | 'secondary' | 'danger'` cho enum-like union.

**Detailed answer (EN):**
- **Declaration merging**: multiple `interface` declarations with the same name automatically merge into one (very useful for module augmentation on third-party libraries, e.g., extending `Express.Request` to attach a `user` field from auth middleware). `type` aliases do not support merging — declaring two `type` aliases with the same name is a compile error.
  ```ts
  interface Request { body: any }
  interface Request { user?: User } // merges cleanly — Request now has both fields
  ```
- **Unions, intersections, mapped types, conditional types, and tuples**: only `type` can express these directly and ergonomically — e.g., `type Status = 'idle' | 'loading' | 'error'`, `type Partial2<T> = { [K in keyof T]?: T[K] }`, `type ReturnOf<F> = F extends (...a: any) => infer R ? R : never`. An `interface` can only describe an object shape (or function/class contract via `implements`) and cannot represent a union directly.
- **Extending**: both support composition, with different syntax — `interface B extends A {}` vs `type B = A & { extra: string }`. With deeply nested intersections, `type` with `&` can produce unflattened intersection types in IDE hover tooltips, whereas `interface extends` always flattens cleanly and is slightly friendlier for compiler performance and error readability — one reason the TypeScript team often recommends `interface` for straightforward object shapes.
- **Common senior-team convention**: use `interface` for **extensible object/class contracts** (component props, domain models, API response shapes — especially public module types consumers may augment), and use `type` for **unions, primitive aliases, tuples, mapped/conditional types, and complex type compositions**.
- **In real-world React/TypeScript**: `interface Props { title: string; onClose: () => void }` is the standard pattern for component props, while `type Variant = 'primary' | 'secondary' | 'danger'` is standard for enum-like unions.

**Follow-up:**

#### fu-1
**VI:** Vì sao đôi khi TypeScript báo lỗi khác nhau giữa `interface` và `type` khi gán vào `Record<string, unknown>` hoặc thực hiện excess property check?
**EN:** Why does TypeScript sometimes behave differently between `interface` and `type` when assigning to `Record<string, unknown>` or running excess property checks?

**Trả lời:**
- Về cốt lõi cả `interface` và `type` đều dùng **structural typing** và đều áp dụng excess property check giống nhau cho fresh object literal.
- Điểm khác biệt kinh điển nằm ở **implicit index signature**: vì `interface` hỗ trợ **declaration merging** (luôn mở để file khác bổ sung property), TypeScript không thể giả định tập key của nó đã khép kín nên từ chối gán `interface User` trực tiếp vào `Record<string, unknown>`.
- Ngược lại, `type User = { id: number; name: string }` là dạng **closed** (không thể merge thêm về sau), nên TypeScript tự suy ra implicit index signature và cho phép gán vào `Record<string, unknown>`.
- Cách xử lý an toàn khi gặp lỗi này với `interface`: đổi sang `type` cho DTO/payload dữ liệu thuần, hoặc thêm index signature tường minh nếu object thực sự chấp nhận key động.

**Answer (EN):**
- At the type-system level, both `interface` and `type` use **structural typing** and enforce identical excess property checks on fresh object literals.
- The subtle mismatch stems from **implicit index signatures**: because an `interface` supports **declaration merging**, TypeScript treats it as open-ended and refuses to assign it directly to `Record<string, unknown>`.
- By contrast, an object `type` alias is **closed** (cannot be augmented later), so TypeScript synthesizes an implicit index signature for it and permits assignment to `Record<string, unknown>`.
- When hitting this in practice, either model plain data payloads as `type` aliases or add an explicit index signature if arbitrary dynamic keys are truly valid.

#### fu-2
**VI:** Trong codebase lớn, `interface extends` khác gì `type` intersection (`&`) về mặt phát hiện xung đột property và hiệu năng compile (`tsc`)?
**EN:** In large codebases, how does `interface extends` differ from `type` intersection (`&`) regarding property conflicts and `tsc` compile performance?

**Trả lời:**
- Khi 2 kiểu có cùng tên property nhưng kiểu dữ liệu xung đột (ví dụ `id: string` vs `id: number`), `interface B extends A` **báo lỗi compile ngay lập tức** tại nơi khai báo, giúp phát hiện thiết kế sai sớm.
- Với `type B = A & { id: number }`, TypeScript **không báo lỗi lúc khai báo** mà âm thầm giao 2 kiểu thành `id: never`, khiến lỗi chỉ bùng ra rất khó đọc tại nơi sử dụng về sau.
- Về hiệu năng type-checker (`tsc`), TypeScript cache cấu trúc phẳng của `interface extends` theo tên tốt hơn, trong khi chuỗi intersection `&` sâu nhiều tầng thường phải tính toán lại (re-evaluate) và tạo thông báo lỗi dài hơn.
- Do đó với các contract object kế thừa nhiều tầng (như design system props kế thừa `ComponentPropsWithoutRef`), `interface extends` thường vừa an toàn hơn vừa giúp IDE/CI phản hồi nhanh hơn.

**Answer (EN):**
- When two shapes declare the same property with incompatible types (e.g., `id: string` vs `id: number`), `interface B extends A` **fails immediately at the declaration site**, surfacing contract mismatches early.
- With `type B = A & { id: number }`, TypeScript silently intersects the conflicting fields into `id: never`, deferring confusing error messages until a consumer actually tries to pass a value.
- From a `tsc` performance standpoint, named `interface extends` hierarchies are cached as flat object types more effectively, whereas deeply nested `&` intersections incur heavier re-evaluation and noisier diagnostics.
- For multi-level component prop hierarchies (such as extending `ComponentPropsWithoutRef`), preferring `interface extends` generally yields stricter checks and faster IDE/CI type-checking.

#### fu-3
**VI:** Khi nào nên dùng toán tử `satisfies` (TS 4.9+) thay cho type annotation (`: Type`) hoặc type assertion (`as Type`)?
**EN:** When should you use the `satisfies` operator (TS 4.9+) instead of a type annotation (`: Type`) or a type assertion (`as Type`)?

**Trả lời:**
- Type annotation (`const routes: Record<string, string> = ...`) ép biến về kiểu rộng hơn, làm **mất toàn bộ literal key và value cụ thể** (IDE không còn autocomplete được tên route có sẵn).
- `as Type` lại **tắt kiểm tra an toàn** theo hướng ép compiler tin developer, dễ che giấu thiếu field hoặc sai kiểu dữ liệu thật lúc runtime.
- `satisfies` kết hợp ưu điểm của cả hai: **validate object khớp hoàn toàn với `interface`/`type` đích** (bắt thiếu field, sai kiểu, excess property) nhưng vẫn **giữ nguyên kiểu suy luận hẹp nhất (narrowest inferred type)**.
- Rất hữu ích cho config map, theme token, route table, hoặc khi kết hợp `as const satisfies Config` để vừa readonly, vừa autocomplete chính xác từng key, vừa đảm bảo đúng schema.

**Answer (EN):**
- A standard annotation (`const routes: Record<string, string> = ...`) widens the value's inferred type, **erasing specific literal keys and values** so you lose exact key autocompletion.
- A type assertion (`as Type`) **bypasses safety checks** by telling the compiler to trust you, which can mask missing properties or mismatched shapes until runtime.
- `satisfies` gives you the best of both worlds: it **validates conformance against a `type` or `interface`** (catching typos and wrong value types) while **preserving the narrowest inferred literal type**.
- It shines for route maps, theme tokens, and lookup tables — especially paired as `as const satisfies Config` to enforce immutability, exact autocomplete, and schema compliance simultaneously.

---

### fe-003
<!-- meta: level=senior; tags=react,virtual-dom,reconciliation -->
**VI:** Giải thích Virtual DOM và Reconciliation trong React. Diffing algorithm hoạt động thế nào, và `key` prop ảnh hưởng gì?
**EN:** Explain Virtual DOM and Reconciliation in React. How does the diffing algorithm work, and what role does the `key` prop play?

**Trả lời chi tiết:**
- **Virtual DOM**: 1 cấu trúc dữ liệu JS nhẹ (plain object tree) đại diện cho UI mong muốn — thao tác trên object JS rẻ hơn nhiều so với thao tác trực tiếp lên DOM thật (DOM thật có hàng trăm property/API nặng mỗi node). React giữ 2 cây: cây hiện tại đang hiển thị và cây mới sau khi state/props đổi, rồi **diff** 2 cây để tìm ra tập thay đổi tối thiểu cần apply lên DOM thật.
- **Reconciliation** (React gọi thuật toán diffing là "reconciliation"): để tránh độ phức tạp O(n³) của thuật toán diff cây tổng quát, React dùng heuristic **O(n)** dựa trên 2 giả định thực tế:
  1. 2 element khác **type** (ví dụ `<div>` → `<span>`, hoặc component A → component B) sẽ sinh ra cây con khác hẳn — React **unmount toàn bộ cây con cũ và mount mới hoàn toàn**, không cố diff sâu bên trong (mất hết state local của cây cũ).
  2. Cùng type → React giữ lại DOM node, chỉ **update props/attributes thay đổi**, rồi đệ quy diff tiếp phần children.
- **Diff children trong list**: nếu không có `key`, React so sánh children theo **thứ tự index** — nếu list bị reorder/insert ở giữa, React hiểu nhầm toàn bộ phần tử sau điểm thay đổi là "đổi nội dung" (update) hoặc unmount/mount lại nhầm thay vì nhận ra "chỉ là đổi vị trí" — gây re-render thừa, mất state local (ví dụ input đang focus/đang gõ bị reset), hoặc animation bị giật.
- **`key` giải quyết vấn đề này**: `key` là "identity" ổn định của 1 phần tử list qua các lần render — React dùng key để match đúng phần tử cũ với phần tử mới dù vị trí index đổi, từ đó chỉ move DOM node thay vì unmount/mount lại, giữ đúng state/focus của từng item.
- **Vì sao không nên dùng index làm key** khi list có thể reorder/insert/delete: index gắn với **vị trí**, không gắn với **identity** của item — khi list đổi thứ tự, index của cùng 1 item logic cũng đổi theo, khiến React match sai item cũ với item mới. Nên dùng key là ID ổn định của data (`item.id`), không phụ thuộc vị trí.

**Detailed answer (EN):**
- **Virtual DOM**: a lightweight JavaScript data structure (plain object tree) representing the desired UI. Creating and diffing JS objects is far cheaper than touching the real DOM directly (where every node carries hundreds of heavy properties and browser layout side effects). React keeps the currently rendered tree and the newly produced tree after a state/props update, then **diffs** them to compute the minimal set of real DOM mutations.
- **Reconciliation** (React's diffing algorithm): to avoid the `O(n³)` cost of general tree-diffing algorithms, React uses an **`O(n)` heuristic** built on two practical assumptions:
  1. Two elements of **different types** (e.g., `<div>` → `<span>`, or Component A → Component B) will produce completely different subtrees — React **unmounts the entire old subtree and mounts a brand-new one** instead of trying to diff deeply (destroying all local state inside the old subtree).
  2. Elements of the **same type** keep the existing DOM node; React only **updates the changed props/attributes** and recursively reconciles their children.
- **Diffing children in lists**: without a `key`, React matches children strictly by **index position**. If items are reordered or inserted in the middle, React mistakenly thinks every subsequent item changed its content (updating or unmounting/remounting the wrong nodes) instead of realizing items merely moved — causing wasted re-renders, corrupted local state (e.g., an input losing focus or keeping the wrong text), and broken animations.
- **How `key` solves this**: `key` provides a stable **identity** for each list element across renders. React matches old and new elements by key even when their indices change, allowing it to move existing DOM nodes in place while preserving each item's internal state and focus.
- **Why you should avoid array index as `key`** for lists that can reorder, insert, or delete: an index reflects **position**, not **item identity**. When the list order changes, the same logical item receives a different index, causing React to pair the wrong old instance with the new item. Always use a stable, unique data ID (such as `item.id`) independent of position.

**Follow-up:**

#### fu-1
**VI:** Fiber architecture (React 16+) thay đổi gì so với Stack reconciler cũ, và vì sao nó là nền tảng của Concurrent React?
**EN:** What did Fiber architecture (React 16+) change compared to the legacy Stack reconciler, and why is it the foundation of Concurrent React?

**Trả lời:**
- Stack reconciler cũ duyệt cây component bằng đệ quy đồng bộ trên JS call stack — một khi bắt đầu render cây lớn thì **không thể tạm dừng giữa chừng**, dễ chặn main thread hàng trăm ms và gây drop frame.
- Fiber biểu diễn mỗi component thành 1 node trong **linked list** (trỏ `child`, `sibling`, `return`) thay vì phụ thuộc call stack, giúp React chia quá trình render thành từng unit nhỏ có thể **pause, abort, hoặc resume**.
- React tách rõ 2 pha: **Render phase** (tính toán diff trên cây work-in-progress, thuần túy và có thể bị ngắt/chạy lại) và **Commit phase** (áp thay đổi vào DOM thật, chạy đồng bộ 1 mạch để UI không bao giờ ở trạng thái nửa vời).
- Kết hợp cơ chế **lanes (priority scheduling)**, Fiber cho phép React tạm dừng công việc ưu tiên thấp (`startTransition`) để xử lý ngay sự kiện khẩn cấp như gõ phím hay click, sau đó mới hoàn tất phần nền.

**Answer (EN):**
- The legacy Stack reconciler traversed component trees via synchronous recursion on the JS call stack — once a heavy update started, it **could not yield**, blocking input and frames until the entire tree finished.
- Fiber replaces stack recursion with a **linked-list tree of Fiber nodes** (`child`, `sibling`, `return` pointers), letting React break rendering into small units of work it can **pause, discard, or resume**.
- Work is split into two distinct phases: an interruptible, pure **Render phase** (building the work-in-progress tree) and a synchronous **Commit phase** (flushing DOM mutations atomically so users never see half-updated UI).
- Paired with **priority lanes**, Fiber can pause low-priority updates (`startTransition`) to service urgent typing or clicks immediately, then resume or rebase the deferred render.

#### fu-2
**VI:** Thay đổi `key` prop một cách có chủ đích trên một component đơn lẻ (không phải list) tạo ra hành vi gì? Khi nào là pattern hay và khi nào là anti-pattern?
**EN:** What happens when you intentionally change the `key` prop on a single non-list component? When is it a clean pattern versus an anti-pattern?

**Trả lời:**
- Khi `key` đổi, React coi đó là một **instance hoàn toàn khác**, lập tức **unmount instance cũ** (chạy cleanup của `useEffect`, hủy DOM và toàn bộ local state) và **mount instance mới** từ đầu.
- **Pattern rất sạch**: reset toàn bộ state nội bộ của form/editor khi đổi entity (ví dụ `<ProfileForm key={userId} user={user} />`), thay vì phải viết nhiều `useEffect` đồng bộ và reset từng field thủ công dễ sót.
- **Anti-pattern cần tránh**: truyền `key={Math.random()}` hoặc `key={Date.now()}` trong render (gây unmount/remount mọi lần re-render, mất focus `<input>` và phá hủy toàn bộ memoization), hoặc đổi `key` chỉ để né việc sửa dependency array bị thiếu trong `useEffect`.
- Cũng cần cân nhắc chi phí nếu subtree bên dưới rất nặng (chứa chart, map, WebSocket) vì remount sẽ khởi tạo lại toàn bộ tài nguyên thay vì chỉ cập nhật dữ liệu.

**Answer (EN):**
- Changing `key` signals to React that this is a **brand-new component identity**, forcing it to **unmount the previous instance** (running effect cleanups and discarding DOM/state) and **mount a fresh one**.
- **Clean pattern**: resetting complex internal form or editor state when switching entities (e.g., `<ProfileForm key={userId} user={user} />`), avoiding fragile `useEffect` chains that manually reset fields.
- **Anti-pattern**: generating unstable keys like `Math.random()` during render (remounting on every render, dropping `<input>` focus, and blowing away caches), or changing `key` as a hack to paper over broken effect dependencies.
- Be mindful of subtree cost: remounting a component that owns heavy DOM nodes, charts, or active subscriptions tears down and recreates those resources from scratch.

#### fu-3
**VI:** Vì sao định nghĩa một child component **bên trong** thân của parent component (`function Parent() { function Child() ... }`) lại phá vỡ reconciliation kể cả khi có `key` cố định?
**EN:** Why does declaring a child component **inside** a parent component's body (`function Parent() { function Child() ... }`) break reconciliation even with a stable `key`?

**Trả lời:**
- Mỗi lần `Parent` re-render, hàm `Child` bên trong bị tạo lại thành một **function reference mới** (`PrevChild !== NextChild`).
- Trong bước diff, React so sánh `element.type` bằng reference equality trước tiên — vì `type` thay đổi nên React kết luận đây là component hoàn toàn khác, bỏ qua cả `key` giống nhau.
- Hệ quả là toàn bộ subtree của `Child` bị **unmount và remount ở mọi lần `Parent` render**, làm mất toàn bộ local state, mất focus/con trỏ trong `<input>`, chạy lại `useEffect` mount, và khởi động lại CSS animation.
- Cách xử lý đúng: luôn **hoist `Child` ra ngoài phạm vi `Parent`** (top-level module) và truyền dữ liệu cần thiết qua props; nếu chỉ cần tái sử dụng markup nhỏ có thể gọi như helper trả JSX hoặc tách thành component độc lập.

**Answer (EN):**
- Every time `Parent` re-renders, the nested `Child` declaration allocates a **brand-new function reference** (`PrevChild !== NextChild`).
- During reconciliation, React checks `element.type` by reference identity first; seeing a different function reference, it treats the subtree as an entirely different component type regardless of a matching `key`.
- As a result, `Child` is **unmounted and remounted on every parent render**, wiping local state, kicking focus out of `<input>` elements, re-running mount effects, and resetting CSS transitions.
- Always **hoist `Child` to module scope** and pass required values via props rather than relying on parent closure variables.

#### fu-4
**VI:** Trong Concurrent Rendering (React 18+), hiện tượng **tearing** là gì và `useSyncExternalStore` giải quyết nó như thế nào?
**EN:** In React 18+ Concurrent Rendering, what is **tearing**, and how does `useSyncExternalStore` prevent it?

**Trả lời:**
- **Tearing** xảy ra khi UI hiển thị **nhiều giá trị không nhất quán cho cùng 1 nguồn state** trong cùng một frame — do Fiber tạm ngắt render giữa chừng, trong lúc đó một external store (ngoài React state) bị mutate, khiến component render trước thấy giá trị cũ còn component render sau thấy giá trị mới.
- React state nội bộ (`useState`/`useReducer`) không bị tearing vì React kiểm soát snapshot của từng render pass; chỉ các external store (Redux, Zustand, `window.matchMedia`, browser history) mới gặp rủi ro này.
- `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` buộc React đọc một snapshot nhất quán và phát hiện nếu store thay đổi giữa lúc render, từ đó chuyển sang re-render đồng bộ để đảm bảo toàn bộ cây thấy cùng 1 version dữ liệu.
- Đây cũng là lý do các thư viện state hiện đại (Redux v8+, Zustand v4+) đều chuyển sang dùng `useSyncExternalStore` bên dưới, kèm `getServerSnapshot` để tránh hydration mismatch trên SSR.

**Answer (EN):**
- **Tearing** happens when different parts of the UI display **inconsistent versions of the same state** in a single paint — caused by Fiber pausing a render while an external mutable store changes, so earlier components read the old value and later ones read the new value.
- React's built-in state (`useState`/`useReducer`) is immune because React versions state per render pass; tearing specifically affects external stores (Redux, Zustand, `window.matchMedia`, custom event emitters).
- `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` lets React verify snapshot consistency during rendering and fall back to a synchronous render if the store mutates mid-pass, guaranteeing a consistent UI.
- Modern state libraries (Redux v8+, Zustand v4+) adopt it under the hood and supply `getServerSnapshot` to keep SSR output aligned during hydration.

---

### fe-004
<!-- meta: level=senior; tags=react,hooks,performance -->
**VI:** Khi nào dùng `useMemo`/`useCallback`, và khi nào chúng gây hại nhiều hơn lợi (premature optimization)?
**EN:** When should you use `useMemo`/`useCallback`, and when do they hurt more than help?

**Trả lời chi tiết:**
- **`useMemo(fn, deps)`**: cache **kết quả tính toán** giữa các lần render, chỉ tính lại khi `deps` đổi. Dùng đúng chỗ khi: tính toán thực sự tốn kém (sort/filter mảng lớn, tính toán phức tạp) chạy lại mỗi render sẽ gây jank nhận thấy được.
- **`useCallback(fn, deps)`**: cache **reference của hàm** — về bản chất là `useMemo` trả về function. Lý do cần: nếu không cache, mỗi lần component render, 1 function literal mới được tạo (reference khác) — nếu function đó được truyền làm prop xuống `React.memo(Child)`, `Child` sẽ **re-render dù props "nhìn giống nhau"** vì reference function khác nhau (so sánh shallow equality thất bại). `useCallback` giữ cùng reference qua các lần render (khi deps không đổi) để `React.memo` hoạt động đúng.
- **Khi nào useMemo/useCallback hại nhiều hơn lợi**:
  - Lạm dụng cho **mọi** giá trị/hàm đơn giản (ví dụ `useMemo(() => a + b, [a, b])` cho phép cộng 2 số) — chi phí so sánh dependency array + giữ cache **có thể đắt hơn** chính việc tính lại giá trị đơn giản đó, lại làm code dài dòng khó đọc hơn không cần thiết.
  - Nếu component con không được `React.memo` bọc, truyền `useCallback` xuống nó **không có tác dụng gì** về performance (con vẫn re-render theo parent bình thường) — chỉ tốn thêm chi phí mà không giải quyết vấn đề gì.
  - Dependency array sai (thiếu dependency, hoặc dependency là object/array tạo mới mỗi lần) khiến cache **không bao giờ invalidate đúng** — còn nguy hiểm hơn vì bug im lặng (data cũ hiển thị sai) khó phát hiện hơn là chậm 1 chút.
- **Nguyên tắc Senior**: đo bằng **React DevTools Profiler** trước khi optimize — xác định component nào thực sự re-render nhiều/chậm, rồi mới quyết định `memo`/`useMemo`/`useCallback` ở đúng chỗ đó. "Optimize theo cảm giác" thường sai chỗ và làm code phức tạp hóa không cần thiết — React vốn đã khá nhanh với virtual DOM diffing cho phần lớn UI thông thường.

**Detailed answer (EN):**
- **`useMemo(fn, deps)`**: caches a **computed value** across renders and recomputes it only when `deps` change. Use it when a computation is genuinely expensive (e.g., sorting/filtering a large dataset or heavy transformations) and re-running it on every render causes noticeable jank.
- **`useCallback(fn, deps)`**: caches a **function reference** — conceptually `useMemo` returning a function. Without it, every render allocates a new function instance with a new reference; if passed to a `React.memo(Child)` component, `Child` still **re-renders even though its props look unchanged** because shallow equality fails on the new function reference. `useCallback` preserves referential stability across renders (while `deps` stay unchanged) so `React.memo` works as intended.
- **When `useMemo`/`useCallback` hurt more than help**:
  - Applying them indiscriminately to **trivial** values or callbacks (e.g., `useMemo(() => a + b, [a, b])`): dependency comparison and cache retention overhead can cost more than recomputing the value while adding noise and reducing readability.
  - Passing `useCallback` to a child that is **not wrapped in `React.memo`**: the child re-renders whenever the parent renders anyway, so memoizing the callback buys zero performance benefit.
  - Incorrect dependency arrays (missing dependencies, or unstable object/array dependencies recreated every render) cause caches to **never invalidate properly or always bust**, introducing subtle stale-data bugs that are far worse than a slightly slower render.
- **Senior principle**: profile first with the **React DevTools Profiler** to pinpoint components that actually re-render frequently or slowly, then apply `React.memo`/`useMemo`/`useCallback` surgically. Speculative optimization usually targets the wrong spot and complicates code unnecessarily — React's reconciliation is already fast enough for most typical UIs.

**Follow-up:**

#### fu-1
**VI:** React Compiler (trước đây gọi là React Forget) giải quyết bài toán memoization như thế nào, và nó yêu cầu codebase tuân thủ điều kiện gì?
**EN:** How does React Compiler (formerly React Forget) solve manual memoization, and what requirements does it impose on a codebase?

**Trả lời:**
- React Compiler là build-time Babel/SWC plugin phân tích data-flow của component và hook để **tự động chèn fine-grained memoization** ở mức biểu thức và JSX element — hiệu quả và chính xác hơn việc đặt `React.memo`/`useMemo`/`useCallback` thủ công.
- Không chỉ memoize callback hay giá trị tính toán, compiler còn tự động giữ ổn định từng nhánh JSX khi các biến nó phụ thuộc không đổi, giảm đáng kể re-render thừa mà không làm rối code.
- Điều kiện tiên quyết là code phải tuân thủ **Rules of React**: render phải thuần túy (pure), không mutate props/state/giá trị đã truyền vào JSX tại chỗ; nếu phát hiện vi phạm, compiler sẽ **bail out** (bỏ qua tối ưu component đó) và báo qua `eslint-plugin-react-compiler`.
- Trên các codebase lớn hiện có, developer vẫn cần hiểu cơ chế referential equality và memoization thủ công để debug khi compiler bail out hoặc làm việc trên dự án chưa bật React Compiler.

**Answer (EN):**
- React Compiler is a build-time compiler plugin that performs static data-flow analysis on components and hooks to **automatically insert fine-grained memoization** for values, callbacks, and individual JSX blocks.
- Because it operates at expression granularity rather than whole-component boundaries, it often outperforms manual `React.memo`/`useMemo`/`useCallback` while keeping component code clean.
- Its core prerequisite is strict adherence to the **Rules of React** (pure rendering, no in-place mutation of props, state, or hook arguments); when a component violates these rules, the compiler safely **bails out** and surfaces warnings via `eslint-plugin-react-compiler`.
- Even with React Compiler rolling out, Senior engineers still need deep intuition for referential equality to diagnose bailouts, third-party library interop, and legacy codebases.

#### fu-2
**VI:** Trước khi nghĩ đến `React.memo` hay `useMemo`, những kỹ thuật composition nào trong React giúp loại bỏ re-render thừa sạch và hiệu quả hơn?
**EN:** Before reaching for `React.memo` or `useMemo`, which React composition patterns eliminate unnecessary re-renders more cleanly?

**Trả lời:**
- **State colocation (đẩy state xuống thấp)**: nếu state chỉ phục vụ 1 vùng nhỏ (như mở/đóng modal hay giá trị ô search), tách vùng đó thành component riêng để re-render chỉ giới hạn trong component con đó thay vì kéo cả trang render lại.
- **Lift content up (`children` prop pattern)**: bọc phần state thay đổi thường xuyên (như scroll position hay hover state) vào một wrapper nhận `<ExpensiveTree />` qua `children` — vì `children` là element object tạo ở parent (không đổi reference khi wrapper re-render), React tự bỏ qua re-render `<ExpensiveTree />` mà không cần `React.memo`.
- **Tách Context theo tần suất thay đổi** (hoặc tách `StateContext` và `DispatchContext`): các component chỉ cần gọi action không bị re-render mỗi khi state thay đổi.
- Những kỹ thuật cấu trúc này không tốn chi phí so sánh props, không có rủi ro stale deps, và thường làm kiến trúc component dễ đọc hơn hẳn.

**Answer (EN):**
- **State colocation (push state down)**: isolate fast-changing state (like a modal toggle or search input) inside the smallest component that owns it so updates never trigger re-renders across sibling subtrees.
- **Lifting content up via `children`**: place frequently changing state (e.g., scroll or hover tracking) inside a wrapper component that renders `{children}`; because the parent creates the `children` element reference, React skips re-rendering `<ExpensiveTree />` automatically without `React.memo`.
- **Splitting Contexts by update frequency** (or separating `StateContext` from `DispatchContext`): components that only trigger actions stay completely insulated from state updates.
- Structural fixes incur zero dependency-comparison overhead, eliminate stale-closure bugs, and usually produce cleaner component boundaries than memoization hooks.

#### fu-3
**VI:** Ngoài mục đích tối ưu tốc độ render, khi nào `useMemo` hoặc `useCallback` lại cần thiết vì **tính đúng đắn (correctness)** của ứng dụng?
**EN:** Beyond raw render performance, when are `useMemo` or `useCallback` necessary for **application correctness**?

**Trả lời:**
- **Ổn định dependency của `useEffect`**: nếu object options hoặc callback được tạo mới mỗi render và nằm trong dependency array của `useEffect`, effect sẽ chạy lại liên tục — gây mở/đóng WebSocket, gọi API lặp, hoặc reset subscription ngoài ý muốn.
- **Ổn định `Context.Provider value`**: truyền inline object `value={{ user, setUser }}` khiến reference thay đổi ở mỗi lần parent render, kéo toàn bộ consumer phía dưới re-render dù `user` không hề đổi — cần `useMemo` bọc object `value`.
- **Giữ nguyên instance của utility có trạng thái nội bộ**: ví dụ hàm `debounce`/`throttle` tạo trong render nếu không được memoize (hoặc lưu qua `useRef`) sẽ bị tạo mới mỗi lần gõ phím, làm mất timer cũ và hỏng hoàn toàn cơ chế debounce.
- Lưu ý: React tài liệu chính thức nhấn mạnh `useMemo` chỉ là **performance hint** (về lý thuyết React có thể xóa cache trong tương lai để giải phóng bộ nhớ), nên nếu cần đảm bảo ngữ nghĩa tạo đúng 1 lần duy nhất (như instance SDK), hãy dùng `useRef` hoặc lazy `useState(() => createInstance())`.

**Answer (EN):**
- **Stabilizing `useEffect` dependencies**: passing a freshly allocated options object or callback into an effect's dependency array causes unintended tear-down and re-execution on every render — breaking WebSocket connections, observers, or fetch lifecycles.
- **Stabilizing `Context.Provider` values**: passing an inline object `value={{ user, setUser }}` creates a new reference on every parent render and forces every consumer to re-render even when `user` is unchanged; memoizing `value` prevents this cascade.
- **Preserving stateful helper instances**: creating a `debounce` or `throttle` wrapper inline without memoization (or a ref) allocates a brand-new timer on every render, silently breaking the debounce behavior.
- Keep in mind React documents `useMemo` as a **performance hint** rather than a semantic guarantee — if an object must strictly be initialized once (such as a client SDK instance), prefer `useRef` or lazy `useState(() => createClient())`.

---

### fe-005
<!-- meta: level=senior; tags=react,nextjs,server-components -->
**VI:** Giải thích Server Components vs Client Components trong React (Next.js App Router). Trade-off khi chọn?
**EN:** Explain Server Components vs Client Components in React (Next.js App Router). What are the trade-offs?

**Trả lời chi tiết:**
- **Server Component (default trong App Router)**: render hoàn toàn trên server (lúc build hoặc mỗi request), kết quả là HTML + 1 "payload" mô tả tree — **không có JS code của component đó được gửi xuống client**, giảm bundle size đáng kể. Có thể `await` trực tiếp DB/API call bên trong component (an toàn vì code/secret không lộ ra client). **Không thể** dùng `useState`, `useEffect`, event handler (`onClick`...), hay bất kỳ browser-only API nào — vì nó không bao giờ "chạy" trên browser.
- **Client Component** (`"use client"` directive ở đầu file): render ra HTML lần đầu ở server (SSR) để có First Paint nhanh, nhưng JS của nó **được gửi xuống client và hydrate** để trở nên interactive — bắt buộc cần cho bất kỳ state/interactivity nào.
- **Trade-off chính**:
  - Bundle size & TTFB/SEO tốt hơn với Server Components — client tải ít JS hơn, đặc biệt lợi cho trang có nhiều nội dung tĩnh/data-heavy nhưng ít tương tác.
  - Nhưng **ranh giới client/server lan truyền theo hướng cha → con**: 1 component import 1 Client Component bên trong nó sẽ buộc toàn bộ cây con của Client Component đó (và children truyền vào nó qua props) đều chạy ở client — nên chiến lược tốt là **đẩy Client Component xuống lá cây component càng sâu càng tốt** (chỉ phần thực sự cần `onClick`/state mới là client, còn layout/data-fetching bao quanh vẫn là server).
  - **`children` pattern đặc biệt**: 1 Server Component có thể được truyền **như children** vào 1 Client Component (ví dụ `<ClientModal>{<ServerContent />}</ClientModal>`) — phần `ServerContent` vẫn render ở server dù nằm "trong" 1 client component, vì React chỉ cần client component biết "render children ở đâu đó", không cần hiểu nội dung children là gì.
- **Data fetching khác hẳn tư duy cũ**: Server Component fetch data trực tiếp bằng `await fetch()`/`await db.query()` ngay trong component, không cần `useEffect` + `useState` + loading state thủ công như trước — nhưng đổi lại mất khả năng fetch lại data theo tương tác client-side thông thường (phải dùng Server Action hoặc revalidate).

**Detailed answer (EN):**
- **Server Components (default in Next.js App Router)**: render exclusively on the server (at build time or per request), streaming HTML plus a serialized component tree payload — **zero component JS is shipped to the client**, significantly shrinking client bundle size. They can `await` database queries or internal APIs directly inside the component safely without exposing credentials or server logic. However, they **cannot** use `useState`, `useEffect`, event handlers (`onClick`, etc.), or browser-only APIs because they never execute in the browser.
- **Client Components** (`"use client"` directive at the top of the file): still SSR initial HTML on the server for a fast First Paint, but their JS bundle **is shipped to the client and hydrated** to become interactive — required for any client state, effects, or event-driven interactivity.
- **Core trade-offs**:
  - Server Components improve bundle size, TTFB, and SEO — clients download far less JS, which pays off heavily on content-rich or data-heavy pages with limited interactivity.
  - However, **the client boundary cascades downward through imports**: marking a module `"use client"` pulls every module it imports into the client bundle as well. The best practice is to **push Client Components down to the leaves of the component tree** so only the small interactive islands ship JS while surrounding layouts and data-fetching wrappers remain on the server.
  - **The `children` slot pattern**: a Server Component can still be passed **as `children`** into a Client Component (e.g., `<ClientModal>{<ServerContent />}</ClientModal>`). `ServerContent` still renders on the server because the Client Component only needs a placeholder slot for `children` and does not import or execute its implementation.
- **Shift in data-fetching model**: Server Components fetch directly with `await fetch()` or `await db.query()` inline, eliminating manual `useEffect` + `useState` + loading-state boilerplate. The trade-off is that client-initiated mutations/refetches no longer happen via local `useEffect` alone and instead rely on Server Actions, route refreshes, or cache revalidation.

**Follow-up:**

#### fu-1
**VI:** Khi Server Component truyền props xuống Client Component, giới hạn serializable cụ thể là gì — những kiểu nào truyền được và những kiểu nào bị chặn?
**EN:** When a Server Component passes props to a Client Component, what are the exact serialization constraints — what is allowed and what is rejected?

**Trả lời:**
- Props đi qua ranh giới Server → Client được tuần tự hóa bằng **React Flight protocol** (mạnh hơn JSON thuần nhưng vẫn phải serialize qua mạng), nên mọi giá trị phải biểu diễn được thành dữ liệu truyền đi.
- **Truyền được**: primitives (`string`, `number`, `boolean`, `null`, `undefined`, `BigInt`), plain objects, arrays, `Date`, `Map`, `Set`, TypedArrays, **JSX/React Elements** (slot `children`), **Promises** (có thể unwrap ở client bằng React `use()`), và **Server Functions (`"use server"`)**.
- **Không truyền được**: hàm JS thường (callback, event handler), class instance (mất prototype/method — ví dụ ORM entity như Prisma/Mongoose model có method), `Symbol` cục bộ, và DOM/Node stream không tương thích.
- Best practice: map dữ liệu ở server thành **plain DTO object** trước khi truyền xuống Client Component, và nếu cần client gọi logic server thì truyền một **Server Action** thay vì function thường.

**Answer (EN):**
- Props crossing the Server → Client boundary are serialized via the **React Flight protocol** (richer than plain JSON, yet still bound by network serialization).
- **Supported**: primitives (`string`, `number`, `boolean`, `null`, `undefined`, `BigInt`), plain objects and arrays, `Date`, `Map`, `Set`, TypedArrays, **React Elements** (e.g., `children`), **Promises** (consumable via React's `use()` hook), and **Server Functions (`"use server"`)**.
- **Unsupported**: regular JavaScript functions (event handlers/callbacks), class instances with methods or prototypes (e.g., rich ORM models), local `Symbol`s, and non-serializable host objects.
- Best practice: map server records into explicit **plain DTOs** before passing them down, and use **Server Actions** whenever a Client Component needs to invoke server-side mutations.

#### fu-2
**VI:** Làm thế nào để ngăn ngừa rò rỉ dữ liệu nhạy cảm (secret, PII, field nội bộ) khi vô tình truyền object từ Server Component xuống Client Component?
**EN:** How do you prevent accidentally leaking sensitive data (secrets, PII, internal fields) across the Server → Client boundary?

**Trả lời:**
- Vì props truyền vào Client Component được nhúng trực tiếp vào **RSC payload (HTML/network response)**, bất kỳ field thừa nào trên object `user` (như `passwordHash`, `stripeCustomerId`, `internalRole`) đều lộ rõ trên trình duyệt kể cả khi UI không render chúng.
- **Tầng Data Access Layer (DAL) + DTO**: không bao giờ truyền nguyên object trả về từ DB query xuống Client Component; luôn chọn lọc field tường minh (`select` trong SQL/ORM và map sang DTO chỉ chứa field công khai).
- **Dùng package `server-only`**: `import 'server-only'` ở đầu các module chứa DB client, API key, hoặc logic nội bộ để build fail ngay lập tức nếu có Client Component nào vô tình import dây chuyền vào.
- **React Taint API** (`experimental_taintObjectReference` / `experimental_taintUniqueValue`): đánh dấu object hoặc token nhạy cảm ở server để React ném lỗi ngay khi chúng bị đẩy qua ranh giới Client Component.

**Answer (EN):**
- Every prop passed to a Client Component is embedded in the **RSC Flight payload** sent over the wire, so extra fields on a `user` record (e.g., `passwordHash`, internal flags, PII) are exposed in browser DevTools even if never rendered.
- **Data Access Layer (DAL) + explicit DTOs**: never pass raw ORM/database rows to Client Components; project only required public columns at query time and map them into narrow DTO objects.
- **Enforce module boundaries with `server-only`**: place `import 'server-only'` at the top of DB helpers, secret-reading utilities, and internal services so builds fail immediately if a Client Component transitively imports them.
- **React Taint APIs** (`experimental_taintObjectReference` / `experimental_taintUniqueValue`): provide defense-in-depth by marking sensitive tokens or records so React throws if they ever cross into client props.

#### fu-3
**VI:** Làm sao tránh request waterfall khi fetch dữ liệu trong Server Components, và `<Suspense>` giúp Streaming SSR cải thiện TTFB/LCP như thế nào?
**EN:** How do you avoid data-fetching waterfalls in Server Components, and how does `<Suspense>` with Streaming SSR improve TTFB and LCP?

**Trả lời:**
- Nếu `await` tuần tự nhiều request độc lập trong cùng 1 Server Component (hoặc chờ parent `await` xong mới render child đi fetch tiếp), tổng thời gian chờ sẽ cộng dồn thành **server-side waterfall**.
- Với các query độc lập trong cùng component, chạy song song bằng `Promise.all([getUser(), getOrders()])` (hoặc `Promise.allSettled` nếu muốn chịu lỗi từng phần); với dữ liệu ở component con sâu hơn, dùng **preload pattern** (khởi chạy promise sớm và cache theo request bằng `React.cache()`).
- Bọc các khối dữ liệu chậm (ví dụ recommendations, analytics widget) trong **`<Suspense fallback={<Skeleton />}>`**: Next.js lập tức stream phần shell HTML và nội dung chính (nhanh) về browser trước, giảm mạnh **TTFB** và **LCP** thay vì chặn toàn bộ response đợi query chậm nhất.
- Khi query chậm hoàn tất trên server, React stream tiếp chunk HTML + script nhỏ qua cùng HTTP connection để thay thế fallback mà không cần thêm vòng round-trip client fetch.

**Answer (EN):**
- Awaiting independent queries sequentially in a Server Component — or blocking a child component's fetch behind a parent's `await` — creates a **server-side waterfall** that adds latency linearly.
- Launch independent queries concurrently with `Promise.all` (or `Promise.allSettled` for partial resilience), and use **preloading paired with `React.cache()`** to kick off fetches early and deduplicate them across the same request.
- Wrap slow, non-critical sections (e.g., recommendations or analytics panels) in **`<Suspense fallback={<Skeleton />}>`** so the server immediately streams the page shell and primary content, dramatically improving **TTFB** and **LCP**.
- As slow queries resolve on the server, React streams the remaining HTML chunks over the same HTTP response and swaps them into place without triggering extra client-side fetch round-trips.

#### fu-4
**VI:** Làm sao tích hợp các React Context Provider (Theme, Auth, TanStack Query) ở root layout trong App Router mà không biến cả ứng dụng thành Client Component?
**EN:** How do you mount global React Context Providers (Theme, Auth, TanStack Query) in the App Router root layout without turning the entire app into Client Components?

**Trả lời:**
- Context (`createContext` / `useContext`) chỉ hoạt động ở Client Component, nhưng nếu đặt `"use client"` trực tiếp trong `app/layout.tsx` hoặc import các page vào file client thì toàn bộ cây con bị kéo vào client bundle.
- Giải pháp chuẩn là tách một component wrapper mỏng như `Providers.tsx` có `"use client"` chỉ nhận `{ children }: { children: React.ReactNode }` và bọc các Provider xung quanh `{children}`.
- Trong `app/layout.tsx` (vẫn là **Server Component**), render `<Providers>{children}</Providers>` — lúc này toàn bộ pages và nested layouts truyền qua `children` vẫn render trên server và không gửi JS thừa xuống client.
- Đẩy các provider xuống **route segment sâu nhất thực sự cần** (thay vì gom hết ở root) để giữ root layout gọn nhẹ và tối ưu bundle cho các trang công khai như landing/marketing.

**Answer (EN):**
- React Context only runs in Client Components, yet marking `app/layout.tsx` with `"use client"` or importing pages inside a client module would pull the whole subtree into the client bundle.
- The standard pattern is a thin `"use client"` wrapper (`Providers.tsx`) that accepts `{ children }: { children: React.ReactNode }` and renders the providers around `{children}`.
- Keep `app/layout.tsx` as a **Server Component** rendering `<Providers>{children}</Providers>` — because `children` are passed as opaque React Element slots, all nested Server Component pages still execute purely on the server.
- Scope feature-specific providers to the **deepest route layout that needs them** rather than hoisting everything to the root, keeping public marketing or landing pages lean.

---

### fe-006
<!-- meta: level=senior; tags=react,hooks -->
**VI:** Phân biệt `useEffect` và `useLayoutEffect`. Cho ví dụ tình huống bắt buộc phải dùng `useLayoutEffect`.
**EN:** Differentiate `useEffect` and `useLayoutEffect`. Give an example where `useLayoutEffect` is required.

**Trả lời chi tiết:**
- **`useEffect`**: effect được lên lịch chạy **sau khi browser đã paint** lên màn hình (bất đồng bộ, không block render) — phù hợp cho hầu hết side-effect: fetch data, subscribe event, logging, analytics. User **có thể thấy** 1 frame trung gian trước khi effect chạy xong.
- **`useLayoutEffect`**: effect chạy **đồng bộ, ngay sau khi DOM đã được mutate nhưng TRƯỚC khi browser paint** — React chờ effect này chạy xong rồi mới cho browser vẽ lên màn hình. Vì vậy nó **block visual update**, dùng sai chỗ sẽ làm UI cảm giác lag (vì mọi logic trong đó phải xong mới render được).
- **Ví dụ bắt buộc dùng `useLayoutEffect`**: đo kích thước/vị trí 1 DOM node (`getBoundingClientRect()`) ngay sau khi nó mount, rồi dùng kích thước đó để **điều chỉnh lại style/position trước khi user nhìn thấy** — ví dụ tooltip tự động đổi hướng hiển thị (trên/dưới) dựa vào việc nó có bị overflow khỏi viewport không.
  ```jsx
  function Tooltip({ targetRef }) {
    const tooltipRef = useRef();
    const [position, setPosition] = useState('bottom');
    useLayoutEffect(() => {
      const rect = tooltipRef.current.getBoundingClientRect();
      if (rect.bottom > window.innerHeight) setPosition('top'); // đo & sửa TRƯỚC khi paint
    }, []);
    // ...
  }
  ```
  Nếu dùng `useEffect` thay vào đây: browser đã **paint tooltip ở vị trí sai (bottom) trước**, rồi effect mới chạy đo và set lại `position`, gây ra 1 frame **nhấp nháy/giật** (flicker) nhìn thấy được — tooltip nhảy từ dưới lên trên trước mắt user.
- **Quy tắc thực tế**: 99% trường hợp dùng `useEffect` là đủ; chỉ chuyển sang `useLayoutEffect` khi chứng minh được có flicker thấy rõ do đo/sửa DOM layout — và cần cẩn trọng vì nó block main thread giữa commit và paint, lạm dụng sẽ làm toàn bộ UI cảm giác đứng/lag.

**Detailed answer (EN):**
- **`useEffect`**: scheduled to run **asynchronously after the browser has painted** the updated DOM to the screen, so it does not block visual rendering. This makes it the right choice for almost all side effects: data fetching, event subscriptions, logging, and analytics. The user **may briefly see** an intermediate frame before the effect completes.
- **`useLayoutEffect`**: runs **synchronously right after React commits DOM mutations, but BEFORE the browser paints**. React waits for the effect (and any synchronous state updates triggered inside it) to finish before letting the browser draw to the screen. Because it **blocks visual updates**, misusing it makes the UI feel sluggish or frozen.
- **Example where `useLayoutEffect` is required**: measuring a DOM node's size or coordinates (`getBoundingClientRect()`) immediately after mount and **repositioning or restyling it before the user sees it** — such as a tooltip that automatically flips above or below its anchor if it would overflow the viewport.
  ```jsx
  function Tooltip({ targetRef }) {
    const tooltipRef = useRef();
    const [position, setPosition] = useState('bottom');
    useLayoutEffect(() => {
      const rect = tooltipRef.current.getBoundingClientRect();
      if (rect.bottom > window.innerHeight) setPosition('top'); // measure & adjust BEFORE paint
    }, []);
    // ...
  }
  ```
  If you used `useEffect` here instead, the browser would **paint the tooltip at the wrong position (`bottom`) first**, and then the effect would measure and flip `position`, causing a visible single-frame **flicker/jump** right in front of the user.
- **Rule of thumb**: `useEffect` covers 99% of cases; reach for `useLayoutEffect` only when you observe real visual flicker caused by DOM measurement/layout adjustment, keeping its body fast since it blocks the main thread between commit and paint.

**Follow-up:**

#### fu-1
**VI:** `useInsertionEffect` (React 18) khác gì `useEffect` và `useLayoutEffect`, và vì sao application code gần như không bao giờ nên dùng nó?
**EN:** How does `useInsertionEffect` (React 18) differ from `useEffect` and `useLayoutEffect`, and why should application code almost never use it?

**Trả lời:**
- Thứ tự chạy trong commit phase: **`useInsertionEffect` (trước khi DOM mutations được gắn) → React commit DOM → `useLayoutEffect` (sau DOM mutation, trước paint) → browser paint → `useEffect` (bất đồng bộ sau paint)**.
- Mục đích duy nhất của `useInsertionEffect` là giúp các **thư viện CSS-in-JS runtime** (Emotion, styled-components) inject thẻ `<style>` vào `<head>` trước khi bất kỳ `useLayoutEffect` nào đọc `getBoundingClientRect()` hay `getComputedStyle()`, tránh browser phải tính lại layout hai lần trong cùng 1 frame.
- Bên trong `useInsertionEffect`, **DOM refs chưa được gắn (`ref.current` có thể là `null`)** và **không được gọi `setState`** — nên nó hoàn toàn không phù hợp cho logic UI thông thường.
- Trong code ứng dụng thực tế, hãy luôn dùng `useEffect` (mặc định), `useLayoutEffect` (chỉ khi đo/chỉnh layout tránh flicker), hoặc chuyển sang zero-runtime CSS (CSS Modules, Tailwind, Vanilla Extract) để loại bỏ hẳn chi phí inject style lúc runtime.

**Answer (EN):**
- Execution order during commit: **`useInsertionEffect` (before DOM mutations) → DOM mutations applied → `useLayoutEffect` (synchronously before paint) → browser paint → `useEffect` (asynchronously after paint)**.
- `useInsertionEffect` exists specifically for **runtime CSS-in-JS libraries** (like Emotion or styled-components) to inject `<style>` tags into `<head>` before any `useLayoutEffect` reads layout metrics, avoiding double style recalculations in a single frame.
- Inside `useInsertionEffect`, **refs are not yet attached** and **scheduling state updates is disallowed**, making it unsuitable for normal application logic.
- Application developers should stick to `useEffect` by default, `useLayoutEffect` only for flicker-free DOM measurements, or adopt build-time CSS solutions (CSS Modules, Tailwind) that eliminate runtime style injection altogether.

#### fu-2
**VI:** Vì sao dùng `useLayoutEffect` trong SSR (Next.js/Remix) lại sinh ra warning, và bạn xử lý thế nào cho component chạy cả server lẫn client?
**EN:** Why does `useLayoutEffect` trigger a warning during SSR (Next.js/Remix), and how do you handle it safely in isomorphic components?

**Trả lời:**
- Trên server không có DOM thật hay bước browser paint nên **`useLayoutEffect` không chạy trong SSR**; nếu nó thay đổi layout hoặc nội dung hiển thị ngay khi hydrate, người dùng sẽ thấy **layout shift hoặc hydration mismatch** giữa HTML server và UI client.
- **Cách 1 — CSS trước tiên**: ưu tiên giải quyết layout bằng CSS thuần (Flex/Grid, Container Queries, CSS Anchor Positioning) để HTML từ server đã đúng vị trí ngay từ đầu mà không cần JS đo đạc.
- **Cách 2 — `useIsomorphicLayoutEffect`**: chọn `typeof window !== 'undefined' ? useLayoutEffect : useEffect` (kỹ thuật các thư viện như Redux/Floating UI dùng) khi chắc chắn effect chỉ ảnh hưởng vị trí overlay/tooltip sau mount và không làm lệch markup HTML ban đầu.
- **Cách 3 — Trì hoãn render phụ thuộc viewport**: với component bắt buộc cần kích thước thật (như chart canvas hay tooltip mở theo tương tác), render placeholder có kích thước cố định trên SSR và chỉ mount phần đo đạc sau khi client hydrate xong.

**Answer (EN):**
- Because the server has no real DOM or paint cycle, **`useLayoutEffect` does not execute during SSR**; React warns you because layout-dependent updates can cause visual jumps or hydration mismatches once the client takes over.
- **Prefer CSS-first layouts**: whenever possible, express positioning and sizing with CSS (Flex/Grid, Container Queries, CSS Anchor Positioning) so server-rendered HTML is already accurate without JS measurements.
- **Use `useIsomorphicLayoutEffect`**: conditionally alias `typeof window !== 'undefined' ? useLayoutEffect : useEffect` (the standard library pattern in Redux and Floating UI) when the effect only adjusts client-only positioning without altering initial HTML structure.
- **Defer viewport-dependent subtrees**: for components that genuinely require measured dimensions (e.g., responsive canvas charts), render a fixed-size skeleton during SSR and mount the measured component after hydration.

#### fu-3
**VI:** React 18 Strict Mode gọi `useEffect` 2 lần ở môi trường dev để làm gì, và làm sao chống race condition khi fetch dữ liệu trong `useEffect`?
**EN:** Why does React 18 Strict Mode run `useEffect` twice in development, and how do you prevent race conditions in async effects?

**Trả lời:**
- Trong development, React 18 Strict Mode giả lập chu kỳ **mount → unmount (chạy cleanup) → remount** ngay lập tức nhằm phát hiện sớm các effect **thiếu cleanup hoặc không idempotent** (rò rỉ listener, duplicate subscription, fetch bị ghi đè) — chuẩn bị cho các tính năng như `<Activity>` / Offscreen giữ state khi ẩn hiện.
- **Race condition kinh điển**: người dùng đổi `id` từ `1` sang `2` rất nhanh; request `1` chậm hơn và trả về *sau* request `2`, ghi đè kết quả cũ lên màn hình của `id = 2`.
- **Cách fix chuẩn**: kết hợp **`AbortController`** trong cleanup (`return () => controller.abort()`) để hủy thực sự HTTP request cũ (tiết kiệm băng thông) kèm cờ `let ignore = false` để đảm bảo callback cũ không bao giờ gọi `setState`, và bỏ qua `AbortError` trong `catch`.
- Ở dự án production, hạn chế tự viết fetch bằng `useEffect` mà dùng **TanStack Query / SWR** hoặc Server Components vì chúng xử lý sẵn cancellation, race condition, caching, và deduplication.

**Answer (EN):**
- In development, React 18 Strict Mode intentionally simulates a **mount → cleanup → remount** cycle to expose effects that **leak resources or aren't idempotent** — ensuring components stay resilient to future features like Offscreen/state-preserving tabs.
- **Classic race condition**: switching `id` quickly from `1` to `2` can let the slower response for `1` resolve *after* `2`, overwriting fresh UI with stale data.
- **Proper cleanup**: cancel in-flight requests using an **`AbortController`** in the effect cleanup (`return () => controller.abort()`), pair it with an `ignore` boolean guard before `setState`, and ignore `AbortError` in the catch handler.
- In production apps, prefer **TanStack Query / SWR** or Server Components over hand-rolled fetch effects so cancellation, request deduplication, race safety, and caching are handled consistently.

---

### fe-007
<!-- meta: level=senior; tags=javascript,closures -->
**VI:** Giải thích Closures trong JavaScript và một bug thực tế thường gặp với closure trong loop (`var` vs `let`).
**EN:** Explain closures in JavaScript and a common real-world bug with closures in loops.

**Trả lời chi tiết:**
- **Closure**: 1 hàm "nhớ" được lexical scope (biến) tại nơi nó được **định nghĩa**, không phải nơi nó được **gọi** — dù scope đó đã kết thúc thực thi, biến vẫn được giữ sống trong memory nhờ closure (vì vẫn còn reference tới nó). Đây là cơ chế nền cho module pattern, memoization, currying, và cả custom hook trong React (mỗi lần component render tạo 1 closure mới "chụp" lại state/props tại thời điểm đó — nguồn gốc của "stale closure" bug trong `useEffect`).
- **Bug kinh điển `var` trong loop**:
  ```js
  for (var i = 0; i < 3; i++) {
    setTimeout(() => console.log(i), 0);
  }
  // Output: 3, 3, 3 (không phải 0, 1, 2 như mong đợi)
  ```
  Nguyên nhân: `var` là **function-scoped** (hoặc global nếu ngoài function), không phải block-scoped — chỉ có **1 biến `i` duy nhất** cho cả vòng lặp. Cả 3 callback trong `setTimeout` đều closure tới **cùng 1 biến `i`** đó. Khi loop chạy xong (đồng bộ, nhanh hơn 0ms timeout), `i` đã bằng 3 — tới lúc 3 callback thực thi (sau đó, bất đồng bộ), chúng đều đọc `i` hiện tại là 3.
- **Fix bằng `let`**: `let` là **block-scoped**, mỗi vòng lặp tạo ra 1 **binding `i` mới riêng** cho iteration đó — mỗi closure trong callback "chụp" đúng giá trị `i` của iteration mình, cho output `0, 1, 2` đúng như mong đợi. Đây là 1 trong những lý do chính ES6 giới thiệu `let`/`const` thay `var`.
- **Fix thủ công trước ES6** (hay bị hỏi để test hiểu closure sâu): dùng **IIFE** (Immediately Invoked Function Expression) để tạo scope riêng cho mỗi iteration:
  ```js
  for (var i = 0; i < 3; i++) {
    (function(j) { setTimeout(() => console.log(j), 0); })(i);
  }
  ```
- **Liên hệ React**: "stale closure" trong `useEffect`/event handler — 1 callback được tạo trong render cũ vẫn giữ (closure) giá trị state/props **tại thời điểm render đó**, nếu không khai báo đúng dependency hoặc dùng `useRef` để lấy giá trị "mới nhất", code có thể vô tình dùng data cũ dù UI đã re-render với data mới.

**Detailed answer (EN):**
- **Closure**: a function "remembers" the lexical scope (variables) from where it was **defined**, not where it is **invoked**. Even after the outer function returns, referenced variables stay alive in memory via the closure. Closures underpin the module pattern, memoization, currying, and React hooks (each render creates a fresh closure capturing that render's snapshot of state/props — which is also the root cause of stale closure bugs in `useEffect`).
- **Classic `var`-in-a-loop bug**:
  ```js
  for (var i = 0; i < 3; i++) {
    setTimeout(() => console.log(i), 0);
  }
  // Output: 3, 3, 3 (instead of the expected 0, 1, 2)
  ```
  Why it happens: `var` is **function-scoped** (or global outside a function), not block-scoped — there is only **one shared `i` variable** across all iterations. All three `setTimeout` callbacks close over that **same `i`**. By the time the synchronous loop finishes, `i` is already `3`, so when the asynchronous callbacks later run, each reads `3`.
- **Fixing with `let`**: `let` is **block-scoped** and creates a **fresh per-iteration binding** of `i` on every loop turn. Each callback closes over its own iteration's `i`, logging `0, 1, 2` as expected. This pitfall was one of the main motivations for introducing `let`/`const` in ES6.
- **Pre-ES6 manual fix** (often asked to test deeper closure understanding): wrap the body in an **IIFE** (Immediately Invoked Function Expression) to create a dedicated function scope per iteration:
  ```js
  for (var i = 0; i < 3; i++) {
    (function(j) { setTimeout(() => console.log(j), 0); })(i);
  }
  ```
- **Connection to React**: "stale closures" in `useEffect` or event handlers occur when a callback created during an earlier render retains that render's state/props values. Without listing proper dependencies (or reading the latest value via a `useRef`), the callback silently operates on outdated data even after the UI has re-rendered.

**Follow-up:**

#### fu-1
**VI:** Memoization bằng closure hoạt động như thế nào — viết nhanh một hàm `memoize` và chỉ ra các bẫy production cần xử lý?
**EN:** How does closure-based memoization work — write a concise `memoize` helper and call out its production pitfalls?

**Trả lời:**
- Hàm bao ngoài khởi tạo cấu trúc `cache` (thường là `Map`) và trả về hàm con; nhờ closure, `cache` được giữ sống xuyên suốt vòng đời hàm trả về và ẩn hoàn toàn khỏi bên ngoài:
  ```js
  function memoize(fn, getKey = (...args) => JSON.stringify(args)) {
    const cache = new Map();
    return function (...args) {
      const key = getKey(...args);
      if (cache.has(key)) return cache.get(key);
      const result = fn.apply(this, args);
      cache.set(key, result);
      return result;
    };
  }
  ```
- **Bẫy memory leak (unbounded cache)**: `Map` tăng mãi không giới hạn nếu đối số đa dạng (user ID, query string) — production cần giới hạn dung lượng (LRU eviction), TTL, hoặc dùng `WeakMap` nếu key là object đơn.
- **Bẫy `JSON.stringify` làm key**: không phân biệt thứ tự key trong object (`{a:1,b:2}` vs `{b:2,a:1}`), bỏ qua `undefined`/function/Symbol, và ném lỗi với circular reference — nên hỗ trợ custom `getKey` hoặc trie `Map`/`WeakMap` theo từng đối số.
- **Bảo toàn `this` và kết quả `undefined`**: dùng `fn.apply(this, args)` thay vì arrow function khi memoize method, và kiểm tra `cache.has(key)` thay vì `if (cache.get(key))` để không tính lại các kết quả hợp lệ là `0`, `false`, hay `undefined`.

**Answer (EN):**
- The outer function allocates a private `cache` (typically a `Map`) and returns an inner wrapper whose closure keeps `cache` alive across calls:
  ```js
  function memoize(fn, getKey = (...args) => JSON.stringify(args)) {
    const cache = new Map();
    return function (...args) {
      const key = getKey(...args);
      if (cache.has(key)) return cache.get(key);
      const result = fn.apply(this, args);
      cache.set(key, result);
      return result;
    };
  }
  ```
- **Unbounded memory growth**: an unconstrained `Map` leaks memory on high-cardinality inputs — production caches need an eviction policy (LRU/max-size), TTL, or a `WeakMap` when keying by single object references.
- **`JSON.stringify` key pitfalls**: it breaks on circular objects, drops functions/`undefined`, and treats `{a:1,b:2}` differently from `{b:2,a:1}` — accept a custom `getKey` or use nested `Map`/`WeakMap` argument tries.
- **Preserving `this` and falsy results**: use `fn.apply(this, args)` for method compatibility and check `cache.has(key)` rather than truthiness so cached `0`, `false`, or `undefined` values still hit the cache.

#### fu-2
**VI:** Closure có thể gây memory leak trong ứng dụng SPA dài hạn bằng cách nào, và bạn debug bằng Chrome DevTools ra sao?
**EN:** How can closures cause memory leaks in long-lived SPAs, and how do you diagnose them in Chrome DevTools?

**Trả lời:**
- **Nguyên nhân phổ biến**: đăng ký event listener (`window.addEventListener`), `setInterval`, hoặc subscription vào store mà quên gỡ khi unmount — callback vẫn sống nên toàn bộ biến nó capture trong closure (kể cả cây DOM detached hay mảng dữ liệu lớn) không bao giờ được Garbage Collector thu hồi.
- **Bẫy V8 shared Lexical Environment**: trong V8, các closure định nghĩa trong cùng một hàm cha **chia sẻ chung một `Context` object**; chỉ cần 1 closure nhỏ còn được giữ tham chiếu, nó có thể vô tình giữ sống luôn biến lớn mà một closure *khác* trong cùng scope tham chiếu tới.
- **Cách debug với Chrome DevTools**: vào tab **Memory → Heap Snapshot**, chụp 3 snapshot theo kỹ thuật *3-snapshot* (trước thao tác → mở/đóng trang hay modal → lặp lại sau khi ép GC), lọc theo **Objects allocated between Snapshot 1 and 2** và tìm các node **Detached HTMLDivElement** hoặc closure còn sót.
- Kiểm tra bảng **Retainers** ở phía dưới để lần ngược chính xác biến closure hoặc listener nào đang nắm tham chiếu ngăn GC dọn bộ nhớ.

**Answer (EN):**
- **Common culprits**: forgetting to remove `window` event listeners, `setInterval` timers, or external store subscriptions on unmount keeps the callback alive — and everything captured in its closure (including detached DOM subtrees or large arrays) stays pinned in memory.
- **V8 shared Context quirk**: inner closures created in the same parent scope **share a single V8 `Context` object**, so one long-lived closure can inadvertently retain a huge variable referenced only by a sibling closure in that same function.
- **Diagnosing in Chrome DevTools**: open **Memory → Heap Snapshot** and use the *three-snapshot technique* (baseline → open/close view → repeat after forcing GC), then inspect objects allocated between snapshots and search for **Detached** DOM nodes.
- Walk the **Retainers** tree from the leaked object back to the GC root to pinpoint the exact closure variable, timer, or listener holding onto it.

#### fu-3
**VI:** Làm sao xử lý lỗi **stale closure** trong React (`setInterval`, event listener, `useEffect`) mà không phải tháo và đăng ký lại listener ở mỗi lần state thay đổi?
**EN:** How do you fix **stale closures** in React (`setInterval`, event listeners, `useEffect`) without tearing down and re-subscribing on every state change?

**Trả lời:**
- **Functional state updater**: khi chỉ cần cập nhật dựa trên giá trị trước đó, viết `setCount(prev => prev + 1)` thay vì `setCount(count + 1)` để loại bỏ hoàn toàn sự phụ thuộc vào biến `count` bị đóng băng trong closure.
- **Dùng `useReducer`**: hàm `dispatch` do React trả về có reference bất biến suốt vòng đời component, nên có thể dispatch action từ bên trong timer/listener mà luôn tính trên state mới nhất trong reducer.
- **Latest-Ref pattern**: lưu callback hoặc state mới nhất vào `const latestRef = useRef(fn); useLayoutEffect(() => { latestRef.current = fn; });` rồi gọi `latestRef.current()` bên trong effect có dependency `[]` — listener chỉ gắn 1 lần nhưng luôn đọc giá trị mới nhất.
- **React `useEffectEvent`** (React 19.2+): chuẩn hóa chính pattern này thành hook chính thức, cho phép tách phần logic cần đọc props/state mới nhất ra khỏi danh sách reactive dependencies của `useEffect`.

**Answer (EN):**
- **Functional state updates**: write `setCount(prev => prev + 1)` instead of `setCount(count + 1)` whenever the next state derives from the previous one, removing the stale variable from the closure altogether.
- **`useReducer` with stable `dispatch`**: React guarantees `dispatch` keeps a stable identity across renders, letting long-lived timers or listeners trigger state transitions that always run against the latest state inside the reducer.
- **The latest-ref pattern**: store the newest callback in a ref (`latestRef.current = callback`) and invoke `latestRef.current()` from an effect with empty/minimal dependencies, avoiding repeated listener teardown.
- **`useEffectEvent` (React 19.2+)**: provides an official primitive for separating non-reactive event logic inside effects so callbacks always observe fresh props and state without re-triggering the effect.

---

### fe-008
<!-- meta: level=senior; tags=css -->
**VI:** CSS Specificity được tính như thế nào? Thứ tự ưu tiên giữa inline style, ID, class, element selector, và `!important`?
**EN:** How is CSS specificity calculated? What's the priority order between inline style, ID, class, element selector, and `!important`?

**Trả lời chi tiết:**
- Specificity được tính theo bộ 4 giá trị **(a, b, c, d)**, so sánh từ trái qua phải (giống so sánh version number):
  - **a**: số lượng inline style (`style="..."` — luôn 1 nếu có, hiếm khi so sánh vì inline luôn thắng mọi selector thường).
  - **b**: số lượng **ID selector** (`#header`).
  - **c**: số lượng **class, attribute selector, pseudo-class** (`.btn`, `[type="text"]`, `:hover`).
  - **d**: số lượng **element/type selector và pseudo-element** (`div`, `::before`). Universal selector `*` và combinator (`>`, `+`, `~`) **không tính điểm** specificity.
- **Thứ tự ưu tiên tăng dần** (bỏ qua `!important`): `element/pseudo-element` < `class/attribute/pseudo-class` < `ID` < `inline style`. Ví dụ `#header .nav a:hover` có specificity (0,1,2,1) — thắng `.nav a` (0,0,2,0) vì có thêm 1 ID.
- **`!important`**: thắng **tất cả** rule thường bất kể specificity, trừ khi có `!important` khác **cũng** áp dụng — khi đó so sánh specificity như bình thường giữa các rule đều có `!important`. Nếu cùng specificity (có hoặc không `!important`), rule khai báo **sau cùng trong source order** thắng (CSS cascade theo thứ tự xuất hiện khi mọi yếu tố khác bằng nhau).
- **Thứ tự cascade đầy đủ hiện đại (CSS Cascade Layers)**: `!important` trong user-agent stylesheet < normal rule theo `@layer`/specificity/source order < `!important` theo thứ tự ngược lại của layer — khá phức tạp, nhưng với hầu hết ứng dụng thực tế chỉ cần nhớ: specificity + source order + `!important` là đủ.
- **Vì sao nên tránh `!important` và ID selector trong style thông thường**: cả 2 làm specificity leo thang khó kiểm soát — khi cần override sau này buộc phải dùng `!important`/ID mạnh hơn nữa, tạo "cuộc chạy đua specificity" khiến CSS khó maintain. CSS Modules/CSS-in-JS/Tailwind phần nào giải quyết vấn đề này bằng cách giảm nhu cầu override toàn cục (scoped class tự động, utility class có specificity đồng nhất thấp).

**Detailed answer (EN):**
- Specificity is represented as a 4-part tuple **(a, b, c, d)** compared lexicographically from left to right (like semantic version numbers):
  - **a**: inline styles (`style="..."` — `1` if present; beats any normal selector).
  - **b**: count of **ID selectors** (`#header`).
  - **c**: count of **classes, attribute selectors, and pseudo-classes** (`.btn`, `[type="text"]`, `:hover`).
  - **d**: count of **element/type selectors and pseudo-elements** (`div`, `::before`). The universal selector (`*`) and combinators (`>`, `+`, `~`) contribute **zero** specificity.
- **Ascending priority order** (ignoring `!important`): `element/pseudo-element` < `class/attribute/pseudo-class` < `ID` < `inline style`. For example, `#header .nav a:hover` has specificity `(0,1,2,1)`, which beats `.nav a` `(0,0,2,0)` due to the ID selector.
- **`!important`**: overrides **all** normal declarations regardless of specificity. When multiple conflicting declarations carry `!important`, they compete by specificity as usual. If specificity (and `!important` status) are tied, the rule declared **later in source order** wins via the standard CSS cascade.
- **Modern full cascade order (CSS Cascade Layers)**: normal rules are evaluated by `@layer` order, then specificity, then source order; `!important` rules invert the layer precedence (earlier layers beat later layers, and user-agent `!important` sits at the very top). In day-to-day apps, however, specificity + source order + `!important` cover most cases.
- **Why to avoid `!important` and ID selectors in regular styling**: both escalate specificity aggressively, forcing future overrides to pile on even stronger IDs or `!important` flags — a "specificity war" that makes stylesheets brittle. CSS Modules, CSS-in-JS, and Tailwind largely avoid this by keeping class names locally scoped and specificity flat and low.

**Follow-up:**

#### fu-1
**VI:** CSS Modules, CSS-in-JS, và Tailwind CSS giải quyết bài toán specificity war như thế nào, và mỗi cách vẫn còn bẫy gì cần lưu ý?
**EN:** How do CSS Modules, CSS-in-JS, and Tailwind CSS solve specificity wars, and what subtle pitfalls remain with each?

**Trả lời:**
- **CSS Modules** biên dịch tên class thành hash duy nhất (`Button_primary__x7a9`), loại bỏ xung đột global và giữ hầu hết selector ở mức phẳng `(0, 0, 1, 0)`; tuy nhiên nếu kết hợp nhiều class từ nhiều file CSS khác nhau trên cùng 1 element, **thứ tự import/chunk của bundler** có thể làm thứ tự cascade khó đoán ở production.
- **CSS-in-JS** (Emotion, styled-components, Vanilla Extract) cũng scope theo component bằng hashed class và gắn chặt style với props, nhưng các thư viện runtime tốn chi phí serialize/inject `<style>` trên client và **không tương thích trực tiếp với React Server Components** (nên xu hướng mới ưu tiên zero-runtime như Vanilla Extract / Panda CSS).
- **Tailwind CSS** giữ gần như toàn bộ utility class ở cùng một mức specificity thấp `(0, 0, 1, 0)` (và gom theo `@layer` trong Tailwind v4), loại bỏ selector lồng sâu.
- Bẫy lớn nhất của Tailwind là **xung đột giữa 2 utility cùng thuộc tính** khi component nhận `className` từ ngoài (ví dụ `p-4` đi kèm `p-2` — cái nào thắng phụ thuộc thứ tự trong stylesheet chứ không phải thứ tự viết trong JSX), cần xử lý bằng `tailwind-merge`.

**Answer (EN):**
- **CSS Modules** compile class names into locally scoped hashes (`Button_primary__x7a9`), preventing global collisions and keeping selectors flat at `(0, 0, 1, 0)`; however, composing classes from multiple CSS files on one element can still suffer from **unpredictable bundler CSS chunk ordering** in production.
- **CSS-in-JS** similarly scopes styles with hashed classes and colocates variants with props, but runtime engines add client-side injection overhead and **do not work inside React Server Components**, pushing teams toward zero-runtime tools (Vanilla Extract, Panda CSS).
- **Tailwind CSS** keeps nearly every utility at uniform single-class specificity `(0, 0, 1, 0)` (organized via `@layer` in v4), eliminating deep descendant selector chains.
- Tailwind's main specificity trap is **conflicting utilities on the same property** when forwarding `className` (e.g., `p-4` alongside `p-2`, where stylesheet declaration order wins rather than JSX string order) — solved cleanly with `tailwind-merge`.

#### fu-2
**VI:** Các pseudo-class hiện đại `:where()`, `:is()`, và `:has()` ảnh hưởng đến CSS specificity như thế nào, và vì sao `:where()` rất hữu ích cho design system?
**EN:** How do modern pseudo-classes `:where()`, `:is()`, and `:has()` affect CSS specificity, and why is `:where()` a superpower for design systems?

**Trả lời:**
- **`:where(...)` luôn có specificity bằng `(0, 0, 0, 0)`**, bất kể bên trong chứa ID hay nhiều class lồng nhau (ví dụ `:where(#sidebar .card > p)` vẫn là `0`).
- **`:is(...)`, `:not(...)`, và `:has(...)`** lấy **specificity cao nhất** trong danh sách đối số truyền vào — ví dụ `:is(.btn, #hero)` mang specificity của `#hero` `(0, 1, 0, 0)` ngay cả khi phần tử đang khớp với `.btn`!
- Trong design system và CSS reset, bọc default selector trong `:where(...)` (ví dụ `:where(.btn) { padding: 8px 16px; }`) cho phép consumer override dễ dàng chỉ bằng **1 utility class đơn giản** mà không cần tăng specificity hay dùng `!important`.
- Lưu ý phụ: `:is()` và `:where()` có **forgiving selector list** (một selector lỗi cú pháp bên trong không làm hỏng toàn bộ rule), giúp viết fallback cross-browser an toàn hơn.

**Answer (EN):**
- **`:where(...)` always contributes `(0, 0, 0, 0)` specificity**, regardless of how complex or ID-heavy the selectors inside its argument list are.
- **`:is(...)`, `:not(...)`, and `:has(...)`** inherit the **highest specificity** from their selector list — so `:is(.btn, #hero)` carries `#hero`'s `(0, 1, 0, 0)` weight even when matching an element via `.btn`.
- In design systems and base resets, wrapping defaults in `:where(...)` (e.g., `:where(.btn)`) guarantees any consumer can override them with a **single plain class** without resorting to `!important` or selector escalation.
- As a bonus, `:is()` and `:where()` use **forgiving selector lists**, meaning an unsupported selector inside the list is ignored rather than invalidating the entire rule.

#### fu-3
**VI:** CSS Cascade Layers (`@layer`) tương tác với specificity và `!important` như thế nào khi kết hợp thư viện bên thứ ba với style của app?
**EN:** How do CSS Cascade Layers (`@layer`) interact with specificity and `!important` when mixing third-party stylesheets with application styles?

**Trả lời:**
- Thứ tự ưu tiên của `@layer` **đứng trên specificity**: một rule nằm trong layer khai báo sau (ví dụ `@layer reset, vendor, components, utilities;`) sẽ **luôn thắng** rule ở layer trước, kể cả khi layer trước có selector phức tạp hơn nhiều (`#app .modal .btn` ở `vendor` vẫn thua `.p-4` ở `utilities`).
- **Style không nằm trong `@layer` (unlayered)** luôn thắng mọi normal rule bên trong bất kỳ `@layer` nào — nên nếu lỡ để reset hay vendor CSS ở ngoài layer thì nó có thể ghi đè ngược lại các utility nằm trong `@layer`.
- **Quy tắc đảo ngược với `!important`**: khi có `!important`, thứ tự layer bị **đảo ngược hoàn toàn** — layer khai báo *sớm nhất* lại có quyền ưu tiên cao nhất (ví dụ `@layer reset` với `!important` thắng `@layer utilities` với `!important`), đúng với triết lý cho phép tầng nền bảo vệ các bất biến quan trọng (như `[hidden]`).
- Ứng dụng thực tế: bọc CSS của thư viện bên thứ ba ngay lúc import (`@import url('vendor.css') layer(vendor);`) để style nội bộ của team luôn override sạch sẽ mà không bao giờ cần chiến tranh specificity.

**Answer (EN):**
- Layer order **takes precedence over selector specificity**: given `@layer reset, vendor, components, utilities;`, a simple class in `utilities` **always beats** a deeply nested ID selector in `vendor`.
- **Unlayered styles always beat layered normal styles**, so leaving a base reset or third-party stylesheet outside `@layer` can unexpectedly override your layered components or utilities.
- **`!important` flips layer priority in reverse**: for `!important` declarations, *earlier* layers win over later layers (and layered `!important` beats unlayered `!important`), allowing foundational layers to protect invariants like `[hidden]`.
- In practice, importing third-party CSS directly into a lower layer (`@import url('vendor.css') layer(vendor);`) lets your application layer override vendor styles cleanly with minimal specificity.

---

### fe-009
<!-- meta: level=senior; tags=react,performance,web-vitals -->
**VI:** Giải thích các chiến lược tối ưu performance của 1 trang React lớn (code splitting, lazy loading, memoization, virtualization).
**EN:** Explain performance optimization strategies for a large React app.

**Trả lời chi tiết:**
- **Code splitting theo route**: `React.lazy(() => import('./Page'))` + `<Suspense fallback={...}>` — chỉ tải JS bundle của route hiện tại, giảm bundle ban đầu đáng kể khi app có nhiều route. Next.js/Vite tự động split theo file-based routing.
- **Lazy loading tài nguyên**: dùng `Intersection Observer` để chỉ load ảnh/component khi gần vào viewport (`loading="lazy"` cho ảnh là cách browser-native đơn giản nhất); với component nặng không cần ngay (ví dụ modal/chart hiếm dùng), dùng `React.lazy` tương tự route splitting.
- **Memoization đúng chỗ**: `React.memo` cho component con re-render tốn kém mà props thường không đổi; `useMemo`/`useCallback` kèm theo để giữ reference ổn định (xem mục 2.4) — luôn đo bằng Profiler trước, không optimize mù.
- **Virtualization (windowing)**: với list dài (hàng nghìn item), chỉ render các item **đang nằm trong viewport** (+ buffer nhỏ 2 bên), còn lại thay bằng khoảng trống có chiều cao tương ứng — dùng thư viện `react-window`/`react-virtualized`/`@tanstack/react-virtual`. Giảm số DOM node từ hàng nghìn xuống vài chục, tránh cả vấn đề render chậm và scroll giật.
- **Tránh re-render thừa từ Context**: 1 `Context.Provider` khi value đổi sẽ re-render **toàn bộ consumer**, dù consumer chỉ dùng 1 phần nhỏ của value — nên tách Context nhỏ theo domain (tránh 1 "god context"), hoặc dùng state management có selector (Zustand/Redux với `useSelector`) để component chỉ re-render khi đúng phần data nó dùng thay đổi.
- **Đo lường đúng cách**: dùng **Lighthouse** cho audit tổng quan, và **Web Vitals** cụ thể: **LCP** (Largest Contentful Paint — tốc độ render nội dung chính, nên < 2.5s), **CLS** (Cumulative Layout Shift — độ "nhảy" layout bất ngờ, nên < 0.1, thường do ảnh/ads chưa có kích thước cố định trước khi load xong), **INP** (Interaction to Next Paint — độ trễ phản hồi tương tác, thay thế FID từ 2024, nên < 200ms). Không optimize dựa trên cảm giác — luôn profile thật để biết bottleneck ở đâu (JS execution, network, hay layout).
- **Bundle analysis**: dùng `webpack-bundle-analyzer`/`vite-plugin-visualizer` để tìm dependency nặng không cần thiết (ví dụ import cả `lodash` chỉ để dùng 1 hàm — nên dùng `lodash-es` với tree-shaking hoặc import riêng `lodash/debounce`).

**Detailed answer (EN):**
- **Route-based code splitting**: use `React.lazy(() => import('./Page'))` paired with `<Suspense fallback={...}>` so the browser only downloads the JS bundle needed for the active route, drastically cutting initial payload size on multi-route apps. Next.js and Vite perform route-level splitting automatically.
- **Lazy loading assets and heavy components**: use `Intersection Observer` to load images or widgets only as they approach the viewport (`loading="lazy"` is the simplest browser-native option for images), and wrap rarely used heavy components (modals, charts, rich editors) in `React.lazy`.
- **Targeted memoization**: wrap expensive child subtrees whose props rarely change in `React.memo`, paired with `useMemo`/`useCallback` to keep prop references stable (see `fe-004`). Always measure with the Profiler first rather than memoizing blindly.
- **Virtualization (windowing)**: for long lists (thousands of rows), render only the items **currently visible in the viewport** plus a small overscan buffer, filling the rest with spacer height via `react-window`, `react-virtualized`, or `@tanstack/react-virtual`. This shrinks thousands of DOM nodes down to a few dozen, fixing both slow initial renders and janky scrolling.
- **Preventing Context-driven over-rendering**: whenever a `Context.Provider` value changes, **every consumer** re-renders even if it only reads a small slice of that value. Split contexts by domain (avoid a single "god context") or adopt a selector-capable store (Zustand or Redux `useSelector`) so components only re-render when the exact slice they subscribe to changes.
- **Measuring before optimizing**: audit holistically with **Lighthouse** and track **Core Web Vitals**: **LCP** (Largest Contentful Paint — main content load speed, target < 2.5s), **CLS** (Cumulative Layout Shift — unexpected layout jumps, target < 0.1, commonly caused by unsized images/ads), and **INP** (Interaction to Next Paint — input responsiveness, replacing FID in 2024, target < 200ms). Never guess — profile to identify whether the bottleneck is JS execution, network, or layout.
- **Bundle analysis**: inspect bundles with `webpack-bundle-analyzer` or `vite-plugin-visualizer` to catch bloated dependencies (e.g., importing all of `lodash` for one helper — switch to tree-shakeable `lodash-es` or a direct subpath import like `lodash/debounce`).

**Follow-up:**

#### fu-1
**VI:** Nếu Lighthouse hoặc dữ liệu thực tế báo CLS (Cumulative Layout Shift) cao, bạn debug và xử lý triệt để như thế nào?
**EN:** If Lighthouse or field telemetry reports a high CLS (Cumulative Layout Shift) score, how do you diagnose and fix it thoroughly?

**Trả lời:**
- **Tìm chính xác element bị dịch chuyển**: dùng Chrome DevTools **Performance panel** (track **Layout Shifts**) hoặc bật **Rendering → Layout Shift Regions** để thấy rõ từng cụm shift (session window), phần tử bị đẩy, và nguồn gốc gây shift.
- **Đặt chỗ trước cho media & embed**: luôn khai báo `width`/`height` hoặc CSS `aspect-ratio` cho `<img>`, `<video>`, `<iframe>` để browser dự trữ đúng không gian trước khi tải xong; với banner/quảng cáo hoặc khối async phía trên nội dung chính, giữ `min-height` bằng skeleton cố định.
- **Chống text reflow do Web Font**: dùng `font-display: optional` (không shift nhưng có thể giữ fallback ở lần đầu) hoặc `font-display: swap` kết hợp `preload` và các CSS font metric overrides (`size-adjust`, `ascent-override`, `descent-override` — Next.js `next/font` tự sinh sẵn) để fallback font khớp chiều cao/độ rộng với web font.
- **Tránh trigger layout bằng animation**: chỉ animate các thuộc tính GPU compositor (`transform`, `opacity`) thay vì `top`/`left`/`height`/`margin`, vì chỉ cần một layout animation không mong muốn cũng cộng dồn CLS.

**Answer (EN):**
- **Pinpoint the exact shifting elements**: inspect the **Layout Shifts** track in Chrome DevTools Performance panel (or enable **Rendering → Layout Shift Regions**) to identify each shift cluster, its score impact, and the triggering DOM insertion.
- **Reserve space upfront for media and async slots**: always declare explicit `width`/`height` or CSS `aspect-ratio` on `<img>`, `<video>`, and `<iframe>` elements, and give async banners, ads, or widgets a fixed `min-height` skeleton so below-the-fold content never jumps.
- **Prevent web-font reflow**: pair `font-display: swap` (or `optional`) with font preloading and CSS font metric overrides (`size-adjust`, `ascent-override` — generated automatically by `next/font`) so fallback typography closely matches the final web font's line metrics.
- **Animate compositor-only properties**: animate `transform` and `opacity` instead of geometric properties like `top`, `height`, or `margin` to avoid triggering layout recalculations mid-interaction.

#### fu-2
**VI:** INP (Interaction to Next Paint) đã thay thế FID trong Core Web Vitals — bạn phân rã và tối ưu INP chậm trong một ứng dụng React lớn như thế nào?
**EN:** INP (Interaction to Next Paint) replaced FID in Core Web Vitals — how do you break down and optimize sluggish INP in a large React app?

**Trả lời:**
- Khác với FID chỉ đo độ trễ của tương tác *đầu tiên*, **INP đo gần như tương tác tệ nhất (p98) trong suốt phiên dùng**, gồm 3 giai đoạn: **Input Delay** (main thread đang bận trước khi handler chạy), **Processing Duration** (thời gian chạy event handler + React render), và **Presentation Delay** (browser tính Style/Layout/Paint).
- **Giảm Input Delay**: loại bỏ Long Tasks (>50ms) nền như hydrate đồng bộ nguyên trang, tracking script nặng, hay timer chạy định kỳ — chia nhỏ bằng `scheduler.yield()` hoặc chuyển sang Web Worker.
- **Giảm Processing Duration trong React**: tách phản hồi tức thời (cập nhật ô input, đóng/mở menu) khỏi phần render nặng bằng `startTransition` hoặc `useDeferredValue`, và tránh gọi `getBoundingClientRect()`/`offsetHeight` xen kẽ ghi DOM gây **forced synchronous layout (layout thrashing)**.
- **Giảm Presentation Delay**: giữ kích thước DOM gọn (virtualization cho list/bảng lớn), áp dụng `content-visibility: auto` với `contain-intrinsic-size` cho các section dài ngoài viewport để browser bỏ qua bước layout/paint khi chưa cuộn tới.

**Answer (EN):**
- Unlike FID (which only measured the first interaction's input delay), **INP captures the near-worst interaction latency across the entire session**, broken into **Input Delay**, **Processing Duration**, and **Presentation Delay**.
- **Cut Input Delay**: eliminate background Long Tasks (>50ms) from monolithic hydration, heavy third-party tags, or polling loops by yielding with `scheduler.yield()` or moving work to Web Workers.
- **Cut Processing Duration in React**: keep urgent visual feedback snappy while wrapping heavy downstream updates in `startTransition`/`useDeferredValue`, and avoid interleaving DOM writes with layout reads (`offsetHeight`, `getBoundingClientRect`) that cause **forced synchronous layouts**.
- **Cut Presentation Delay**: shrink active DOM size via list virtualization and apply `content-visibility: auto` (with `contain-intrinsic-size`) to offscreen sections so the browser skips laying out and painting unseen subtrees.

#### fu-3
**VI:** Virtualization (`react-window` / `@tanstack/react-virtual`) mang lại trade-off ẩn nào về UX, accessibility, và kỹ thuật — bạn xử lý chúng ra sao?
**EN:** What hidden UX, accessibility, and engineering trade-offs does list virtualization (`react-window` / `@tanstack/react-virtual`) introduce, and how do you mitigate them?

**Trả lời:**
- **Hỏng `Ctrl+F` của trình duyệt và ảnh hưởng SEO**: vì các row ngoài viewport không tồn tại trong DOM, người dùng không thể tìm kiếm bằng trình duyệt và crawler khó lập chỉ mục — với danh sách lớn cần cung cấp thanh search/filter riêng (hoặc cân nhắc pagination/server search khi SEO quan trọng).
- **Accessibility & keyboard navigation**: screen reader chỉ đếm số phần tử hiện có trong DOM thay vì tổng danh sách — cần gắn `aria-setsize` (tổng số item), `aria-posinset` (vị trí thật), và quản lý focus khi dùng phím mũi tên/PageDown để không bị nhảy focus lúc row cũ unmount.
- **Chiều cao hàng biến đổi (variable row height)**: khi nội dung text dài ngắn khác nhau hoặc có accordion mở rộng, phải dùng dynamic measurement (`measureElement` + `ResizeObserver`) kết hợp ước lượng chiều cao ban đầu tốt để scrollbar không bị giật.
- **Blank flash khi cuộn nhanh**: cấu hình `overscan` hợp lý (ví dụ 5–10 item ngoài viewport) để đánh đổi một ít DOM node lấy trải nghiệm cuộn mượt mà hơn.

**Answer (EN):**
- **Broken native `Ctrl+F` and SEO gaps**: because offscreen rows are absent from the DOM, in-page browser find and crawler indexing break — provide dedicated in-app search/filtering, or prefer pagination when SEO matters.
- **Accessibility and keyboard focus**: screen readers misreport list length unless you explicitly set `aria-setsize` and `aria-posinset`, and focus management must survive row unmounting during keyboard scrolling.
- **Variable row heights**: dynamic text wrapping or expandable rows require runtime measurement (`measureElement` / `ResizeObserver`) plus accurate initial size estimates so the scrollbar thumb doesn't jump erratically.
- **Blank flashes during fast scrolling**: tune the `overscan` buffer (e.g., 5–10 extra items above and below the viewport) to trade a small DOM footprint for smooth rapid scrolling.

#### fu-4
**VI:** Lighthouse đạt điểm xanh 95+ ở máy dev nhưng người dùng thật vẫn kêu ứng dụng chậm/giật — bạn điều tra theo quy trình nào?
**EN:** Lighthouse scores 95+ locally, yet real users still complain the app feels sluggish — how do you investigate?

**Trả lời:**
- **Thu thập RUM (Real User Monitoring)**: Lighthouse chỉ đo lab data lúc tải trang ban đầu trên 1 kịch bản cố định; cần gắn thư viện `web-vitals` (hoặc Sentry/Datadog RUM) để đo **p75 LCP/INP/CLS** theo từng route, thiết bị (đặc biệt Android tầm trung), và tình trạng mạng thực tế.
- **Tái hiện với môi trường sát người dùng thật**: bật **CPU 4x–6x slowdown** và **Fast 3G/4G throttling** trong Chrome DevTools, nạp dataset production lớn (hàng nghìn record thay vì 5 mock item ở local) để lộ ra bottleneck thực sự.
- **Profile tương tác sau tải trang**: dùng **React DevTools Profiler** (bật *Record why each component rendered*) kết hợp Chrome Performance flamegraph khi thao tác các luồng người dùng phàn nàn (gõ filter, chuyển tab, mở drawer) để bắt wasted re-renders hoặc Long Tasks.
- **Kiểm tra Memory & GC pause**: với app người dùng mở cả ngày (dashboard, SaaS), mở Chrome **Performance Monitor** xem JS Heap có tăng hình răng cưa không giảm hay DOM nodes có phình liên tục gây Garbage Collection pause làm khựng UI hay không.

**Answer (EN):**
- **Instrument Real User Monitoring (RUM)**: Lighthouse only simulates initial page load in a sterile lab; collect field **p75 LCP, INP, and CLS** via `web-vitals` (or Datadog/Sentry RUM) segmented by route, device class (especially mid-tier Android), and network.
- **Reproduce realistic constraints**: enable **4x–6x CPU throttling** in Chrome DevTools and test against production-scale datasets (thousands of rows, real user permissions) rather than small local fixtures.
- **Profile post-load interactions**: record problematic user flows (typing filters, switching tabs, opening drawers) in both the **React Profiler** (with render reasons enabled) and Chrome's Performance flamegraph to catch wasted renders and Long Tasks.
- **Audit memory growth and GC pauses**: for long-lived tabs like dashboards, watch Chrome's **Performance Monitor** for steadily climbing JS Heap size or leaked DOM nodes that trigger frequent stop-the-world GC jank.

---

### fe-010
<!-- meta: level=senior; tags=testing,react -->
**VI:** Giải thích sự khác nhau giữa Unit Test, Integration Test, và E2E Test trong frontend. Công cụ nào bạn dùng cho mỗi loại?
**EN:** Explain Unit Test vs Integration Test vs E2E Test for frontend.

**Trả lời chi tiết:**
- **Unit test**: test 1 đơn vị nhỏ nhất (1 function thuần, 1 custom hook, 1 component đơn giản) **độc lập**, mock mọi dependency bên ngoài (API call, module khác) — chạy cực nhanh (ms), dễ xác định chính xác chỗ lỗi khi fail. Công cụ: **Jest** hoặc **Vitest** (nhanh hơn, tích hợp tốt với Vite) + `@testing-library/react-hooks` cho custom hook.
- **Integration test**: test **nhiều unit kết hợp với nhau** theo cách user thực sự tương tác — ví dụ render cả 1 form component (gồm input, validation hook, submit button) và giả lập user gõ/click thật, kiểm tra kết quả cuối cùng hiển thị đúng, **không mock chi tiết nội bộ** (chỉ mock boundary ngoài như network call). Công cụ chủ đạo: **React Testing Library** (RTL) với triết lý "test như user thấy" — ưu tiên query theo role/text (`getByRole`, `getByText`) thay vì implementation detail (class name, component instance), giúp test ít vỡ khi refactor code nội bộ.
- **E2E test**: test **toàn bộ flow qua UI thật** trên browser thật (hoặc browser engine giả lập), từ đầu tới cuối qua nhiều trang/API thật (hoặc staging environment gần giống production) — chậm nhất (giây tới phút mỗi test), nhưng cho độ tin cậy cao nhất là "cái user thực sự trải nghiệm có work không". Công cụ: **Playwright** (hỗ trợ đa browser, tốc độ và API hiện đại, auto-wait tốt) hoặc **Cypress** (DX tốt, time-travel debugging, nhưng giới hạn hơn về multi-tab/cross-origin so với Playwright).
- **Testing Pyramid**: nên có **nhiều unit test nhất** (rẻ, nhanh, chạy mỗi lần save code), **ít hơn integration test** (test các luồng quan trọng kết hợp nhiều phần), và **ít nhất E2E test** (chỉ test critical path — login, checkout, các luồng business quan trọng nhất) vì chúng chậm, dễ flaky (fail không ổn định do timing/network), và tốn công maintain khi UI đổi.
- **Vì sao RTL khuyên tránh test implementation detail**: nếu test query theo `className` hoặc gọi trực tiếp internal method của component, refactor nội bộ (dù hành vi với user không đổi) sẽ làm test fail giả (false positive) — ngược lại, test theo "cái user thấy được" (`getByRole('button', {name: 'Submit'})`) chỉ fail khi hành vi thực sự thay đổi, đúng với mục tiêu test là bảo vệ hành vi, không phải bảo vệ implementation.

**Detailed answer (EN):**
- **Unit tests**: verify the smallest isolated unit (a pure utility function, a custom hook, or a simple component) with external dependencies (APIs, collaborator modules) mocked out. They run in milliseconds and pinpoint exact failures. Tools: **Jest** or **Vitest** (faster, native Vite integration), plus `@testing-library/react` / `@testing-library/react-hooks` for hooks.
- **Integration tests**: verify **multiple units working together** the way a real user interacts with them — e.g., rendering a complete form (inputs, validation hook, submit button), simulating typing and clicking, and asserting on the rendered outcome while **avoiding internal mocks** (mocking only outer boundaries like network requests). Primary tool: **React Testing Library (RTL)**, which follows the principle of testing what the user sees — querying by accessible role/text (`getByRole`, `getByText`) instead of implementation details (class names, internal state) so tests stay resilient to refactors.
- **End-to-End (E2E) tests**: exercise **complete user journeys through real UI** in a real browser across multiple pages and real (or staging) backend services. They are the slowest (seconds to minutes per test) but deliver the highest confidence that the actual user experience works. Tools: **Playwright** (cross-browser, fast, modern API, strong auto-waiting) or **Cypress** (great DX and time-travel debugging, though more constrained around multi-tab and cross-origin flows than Playwright).
- **Testing Pyramid**: maintain the **largest base of unit tests** (cheap, fast, run on every save), a **solid middle layer of integration tests** (covering key multi-component workflows), and the **smallest set of E2E tests** focused strictly on critical business paths (login, checkout, core flows) because E2E tests are slower, more prone to timing/network flakiness, and costlier to maintain as UI evolves.
- **Why RTL discourages testing implementation details**: querying by CSS `className` or invoking internal component methods causes false-positive test failures whenever you refactor internals without changing user-facing behavior. Testing through visible semantics (`getByRole('button', { name: 'Submit' })`) ensures tests fail only when real user behavior breaks.

**Follow-up:**

#### fu-1
**VI:** Test bị flaky (lúc pass lúc fail bất thường) trong CI — bạn phân loại nguyên nhân gốc và xử lý dứt điểm bằng cách nào?
**EN:** Tests are flaking intermittently in CI — how do you root-cause and permanently eliminate flakiness?

**Trả lời:**
- **Race condition do async UI chưa sẵn sàng**: thay các query đồng bộ `getBy*` hoặc `sleep`/`waitForTimeout` cứng bằng **`findBy*`**, **`waitFor`** (RTL) và cơ chế **auto-waiting + web-first assertions** (`await expect(locator).toBeVisible()`) trong Playwright.
- **Rò rỉ state giữa các test (shared mutable state)**: dọn sạch toàn bộ singleton store (Zustand/Redux), TanStack Query `QueryClient` (tạo mới mỗi test với `retry: false`), `localStorage`, MSW handlers (`server.resetHandlers()`), và fake timers (`vi.useRealTimers()`) trong `afterEach`.
- **Phụ thuộc thời gian thực, timezone, hoặc độ chậm CPU trên CI**: cố định đồng hồ bằng fake timers cho logic liên quan debounce/date/countdown, truyền timezone cố định (`TZ=UTC`), và tránh assertion mong manh phụ thuộc kích thước viewport chưa cấu hình.
- **Thu thập chứng cứ khi fail trên CI**: bật **Playwright Trace Viewer** (`trace: 'on-first-retry'`) cùng screenshot/video để xem lại timeline DOM + network request từng mili-giây, đồng thời chạy test nghi ngờ lặp lại nhiều lần (`--repeat-each=20`) để xác nhận đã hết hẳn flaky trước khi merge.

**Answer (EN):**
- **Async timing race conditions**: replace synchronous `getBy*` assertions and hardcoded `sleep`/`waitForTimeout` calls with RTL's async **`findBy*`/`waitFor`** or Playwright's **auto-waiting web-first assertions** (`await expect(locator).toBeVisible()`).
- **Cross-test state leakage**: enforce strict per-test isolation in `afterEach` — instantiate a fresh `QueryClient` (with `retry: false`), reset Zustand/Redux stores, clear `localStorage`, call `server.resetHandlers()` for MSW, and restore real timers.
- **Clock, timezone, and CI CPU variance**: freeze clocks with fake timers for debounce/countdown tests, pin `TZ=UTC` in CI, and avoid brittle assertions sensitive to slower CI runner scheduling.
- **Capture forensic artifacts**: enable **Playwright traces on first retry** (`trace: 'on-first-retry'`) to inspect exact DOM snapshots and network timelines, and stress-test fixes with `--repeat-each=20` before merging.

#### fu-2
**VI:** Testing Trophy (Kent C. Dodds) khác gì Testing Pyramid truyền thống đối với ứng dụng React hiện đại, và bạn phân bổ ngân sách test thế nào?
**EN:** How does the Testing Trophy (Kent C. Dodds) differ from the classic Testing Pyramid for modern React apps, and how do you allocate test effort?

**Trả lời:**
- **Testing Pyramid** ưu tiên đáy rộng gồm rất nhiều unit test cô lập từng component/module (thường phải mock nhiều component con hoặc hook), dễ dẫn đến tình trạng test toàn pass nhưng app vẫn gãy khi ghép các phần lại với nhau.
- **Testing Trophy** đặt tầng **Static Analysis** (TypeScript strict + ESLint) làm chân đế rẻ nhất để chặn lỗi type/syntax, sau đó dồn **phần lớn công sức vào Integration Tests** (render cả feature/page bằng RTL + MSW) vì chúng đem lại tỷ lệ *độ tin cậy / chi phí bảo trì* cao nhất.
- **Unit tests** vẫn rất giá trị nhưng nên tập trung vào **pure logic phức tạp** (tính giá/thuế, parser, state reducer, date utility, custom hook độc lập) thay vì viết unit test máy móc cho từng presentational component đơn giản.
- **E2E tests** (Playwright) giữ gọn ở tầng đỉnh cho các **critical business paths** (đăng nhập, checkout, phân quyền chính) chạy với backend thật hoặc staging để xác nhận wiring từ trình duyệt tới DB.

**Answer (EN):**
- The classic **Testing Pyramid** favors a huge base of isolated unit tests that heavily mock sibling modules — which often stay green even when real component wiring breaks.
- The **Testing Trophy** starts with cheap **Static Analysis** (strict TypeScript + ESLint) at the base, then invests the **bulk of effort in Integration Tests** (rendering full feature flows with RTL + MSW) because they deliver the highest confidence per maintenance dollar.
- **Unit tests** remain valuable when focused on **complex pure logic** (pricing calculators, reducers, parsers, standalone hooks) rather than testing trivial presentational wrappers in isolation.
- **E2E tests** (Playwright) sit leanly at the top, protecting **revenue-critical end-to-end journeys** (auth, checkout, permissions) against a real browser and backend.

#### fu-3
**VI:** So sánh việc mock API bằng **MSW (Mock Service Worker)** với việc mock trực tiếp `fetch`/`axios` bằng `vi.fn()`/`jest.fn()` — trade-off khi chọn?
**EN:** Compare mocking APIs with **MSW (Mock Service Worker)** versus directly mocking `fetch`/`axios` with `vi.fn()`/`jest.fn()` — what are the trade-offs?

**Trả lời:**
- **MSW chặn ở tầng network boundary** (Service Worker trên browser, request interceptor trong Node) nên toàn bộ code ứng dụng — từ `fetch`/`axios` client, interceptors, header auth, JSON parsing cho tới TanStack Query cache/retry — đều chạy thật như production.
- **Bền vững khi refactor**: nếu team đổi từ `axios` sang `fetch` hay tái cấu trúc API wrapper, bộ test dùng MSW gần như không cần sửa; ngược lại mock `axios.get = vi.fn()` bị buộc chặt vào chi tiết triển khai và rất dễ hỏng khi refactor.
- **Tái sử dụng đa môi trường**: cùng một tập handler của MSW có thể dùng chung cho **Vitest/Jest integration tests, Storybook stories, local dev khi backend chưa sẵn sàng, và thậm chí E2E edge-case tests** (mô phỏng lỗi 500, timeout, rate limit).
- **Trade-off**: MSW tốn thêm bước setup ban đầu và overhead nhẹ hơn so với 1 dòng `vi.fn()` (cần giữ handler đồng bộ với API contract/OpenAPI để tránh *mock drift*); với unit test nhỏ cho một helper thuần, `vi.fn()` vẫn nhanh gọn hơn.

**Answer (EN):**
- **MSW intercepts at the network boundary** (via Service Worker in browsers or HTTP interception in Node), exercising your real `fetch`/`axios` client, auth headers, serialization, and TanStack Query caching/retry logic.
- **Refactor resilience**: swapping `axios` for native `fetch` or refactoring your API client won't break MSW tests, whereas `vi.mock('axios')` couples tests tightly to internal implementation details.
- **Cross-workflow reuse**: the exact same MSW request handlers can power **Vitest/Jest integration tests, Storybook stories, local development against unfinished APIs, and E2E error-state simulations** (500s, timeouts, 429s).
- **Trade-offs**: MSW requires modest upfront setup and discipline to keep mock fixtures aligned with OpenAPI/backend schemas (avoiding *mock drift*); for isolated unit tests of tiny helpers, a direct `vi.fn()` remains simpler.

---

### fe-011
<!-- meta: level=senior; tags=accessibility,react -->
**VI:** WCAG là gì? Nêu 3-4 nguyên tắc accessibility quan trọng nhất khi build component React (ví dụ modal, dropdown).
**EN:** What is WCAG? Name 3-4 key accessibility principles when building React components.

**Trả lời chi tiết:**
- **WCAG (Web Content Accessibility Guidelines)**: chuẩn quốc tế (do W3C ban hành) định nghĩa thế nào là web accessible, có 3 mức tuân thủ A/AA/AAA (AA là mức thường được yêu cầu bởi luật/doanh nghiệp). 4 nguyên tắc gốc **POUR**: **P**erceivable (nội dung phải cảm nhận được — contrast đủ, có text alternative cho ảnh), **O**perable (thao tác được — dùng được bằng keyboard, không chỉ mouse), **U**nderstandable (dễ hiểu — label rõ ràng, lỗi form thông báo cụ thể), **R**obust (hoạt động tốt với các công nghệ hỗ trợ như screen reader, tương thích nhiều trình duyệt/AT).
- **Modal/Dialog accessibility checklist**:
  - **Focus trap**: khi modal mở, focus phải bị "nhốt" bên trong modal (Tab/Shift+Tab chỉ xoay vòng trong các element của modal), không để user Tab ra ngoài vào nội dung bị che khuất phía sau.
  - **Focus restoration**: khi đóng modal, trả focus về đúng element đã trigger mở modal (thường là button) — không để focus "biến mất" (quay về `<body>`), gây mất định hướng với người dùng screen reader/keyboard.
  - **`role="dialog"` + `aria-modal="true"`**: báo cho screen reader đây là 1 dialog modal, nội dung phía sau bị "ẩn" khỏi accessibility tree trong lúc modal mở (tránh screen reader đọc nhầm nội dung bị che).
  - **Đóng bằng phím ESC**: convention chuẩn mọi user (đặc biệt dùng keyboard) đều mong đợi.
  - **`aria-labelledby`** trỏ tới heading của modal để screen reader đọc title khi focus vào.
- **Dropdown/Combobox accessibility checklist**:
  - Điều hướng bằng **Arrow Up/Down** để di chuyển qua các option, **Enter** để chọn, **Escape** để đóng — không chỉ dựa vào click chuột.
  - `aria-expanded` phản ánh đúng trạng thái đóng/mở, `role="combobox"`/`role="listbox"` + `aria-activedescendant` để screen reader biết option nào đang được highlight mà không cần focus thực sự di chuyển DOM.
- **Nguyên tắc chung khác hay bị bỏ qua**: contrast ratio tối thiểu 4.5:1 cho text thường (AA), **`aria-live="polite"`** cho thông báo động (ví dụ "Đã lưu thành công") để screen reader tự đọc khi nội dung đổi mà không cần user focus vào đó, và luôn test bằng **keyboard-only** (bỏ mouse, chỉ dùng Tab/Enter/Arrow) để tự phát hiện vấn đề cơ bản trước khi cần tool chuyên dụng.

**Detailed answer (EN):**
- **WCAG (Web Content Accessibility Guidelines)**: the W3C international standard defining web accessibility across three conformance levels — A, AA, and AAA (with **AA** being the standard legal and enterprise target). It rests on the four **POUR** principles: **P**erceivable (sufficient contrast, text alternatives for non-text content), **O**perable (fully usable via keyboard, not just a mouse), **U**nderstandable (clear labels, actionable form error messages), and **R**obust (reliable across browsers and assistive technologies like screen readers).
- **Modal/Dialog accessibility checklist**:
  - **Focus trap**: while open, keyboard focus must stay trapped inside the modal (`Tab`/`Shift+Tab` cycle within modal controls) so users cannot tab into obscured background content.
  - **Focus restoration**: on close, return focus to the exact trigger element that opened the modal (typically a button) instead of letting focus drop back to `<body>`, which disorients keyboard and screen-reader users.
  - **`role="dialog"` + `aria-modal="true"`**: informs screen readers that the element is a modal dialog and hides background content from the accessibility tree while it is open.
  - **Escape key dismissal**: pressing `Escape` closes the modal — a universal keyboard expectation.
  - **`aria-labelledby`**: references the modal's heading so screen readers announce the dialog title upon focus.
- **Dropdown/Combobox accessibility checklist**:
  - Full keyboard navigation: **Arrow Up/Down** to move between options, **Enter** to select, and **Escape** to dismiss — never mouse-only.
  - Keep `aria-expanded` synced with open/closed state, and use `role="combobox"`/`role="listbox"` along with `aria-activedescendant` so screen readers announce the highlighted option without moving actual DOM focus away from the input.
- **Other frequently overlooked essentials**: minimum `4.5:1` color contrast for normal text (WCAG AA), **`aria-live="polite"`** regions for dynamic status updates (e.g., "Saved successfully") so screen readers announce changes without stealing focus, and routine **keyboard-only testing** (unplug the mouse and navigate purely with `Tab`/`Enter`/`Arrow` keys) to catch baseline issues early.

**Follow-up:**

#### fu-1
**VI:** Dùng thư viện Headless UI (Radix UI, React Aria, Base UI) có lợi ích gì cho accessibility so với tự build từ đầu, và khi nào cần cẩn trọng?
**EN:** What accessibility advantages do headless UI libraries (Radix UI, React Aria, Base UI) provide over building from scratch, and what caveats still apply?

**Trả lời:**
- **Giải quyết trọn vẹn edge cases của WAI-ARIA**: các thư viện headless đã implement và test kỹ các tương tác phức tạp như nested modal focus trap, khóa nền bằng `inert`/`aria-hidden`, roving `tabindex`, typeahead trong dropdown, và liên kết `aria-controls`/`aria-activedescendant`.
- **Tương thích chéo giữa screen reader & thiết bị**: hành vi thực tế giữa VoiceOver (macOS/iOS), NVDA, và JAWS có rất nhiều điểm dị biệt mà tự viết khó bao phủ; riêng React Aria còn chuẩn hóa tương tác touch/pointer/keyboard trên mobile rất kỹ.
- **Tách biệt hành vi khỏi giao diện**: bạn vẫn toàn quyền kiểm soát styling (Tailwind, CSS Modules, Design System tokens) mà không phải gồng mình override CSS của thư viện UI đóng gói sẵn.
- **Lưu ý không được chủ quan**: headless không tự bảo đảm **color contrast**, **focus ring rõ ràng** (đừng xóa `outline` mà không thay bằng `:focus-visible`), **label ngữ nghĩa đúng nội dung**, hay thứ tự heading hợp lý — những phần này vẫn thuộc trách nhiệm đội ngũ sản phẩm.

**Answer (EN):**
- **Battle-tested WAI-ARIA edge cases**: headless libraries handle notoriously tricky details out of the box — nested modal focus traps, background `inert`/`aria-hidden` isolation, roving `tabindex`, listbox typeahead, and `aria-activedescendant` wiring.
- **Cross-assistive-tech quirks**: real-world behavior diverges significantly across VoiceOver, NVDA, JAWS, and mobile screen readers; libraries like React Aria and Radix absorb years of cross-browser/AT bug fixes.
- **Full styling freedom**: you keep complete control over your design system's visual layer (Tailwind, CSS Modules) without fighting opinionated stylesheets.
- **Not a silver bullet**: headless primitives still rely on you for **color contrast**, visible **`:focus-visible` indicators**, meaningful accessible labels, and logical heading/landmark structure.

#### fu-2
**VI:** Trong ứng dụng SPA (React Router / Next.js), làm sao quản lý **focus** và **thông báo screen reader** đúng chuẩn khi chuyển route hoặc hiện toast/lỗi async?
**EN:** In a Single Page Application (React Router / Next.js), how do you manage **focus** and **screen-reader announcements** during client-side route transitions and async toasts?

**Trả lời:**
- **Vấn đề của SPA route change**: khác với multi-page truyền thống (browser tự reload, đọc `<title>` mới và đưa focus lên đầu trang), chuyển trang client-side giữ nguyên DOM nên người dùng screen reader không biết trang đã đổi và focus có thể bị rơi tự do về `<body>`.
- **Xử lý route transition**: cập nhật `document.title` rõ ràng theo từng trang, di chuyển focus có kiểm soát tới heading chính (`<h1 tabIndex={-1}>`) hoặc container `<main>` (dùng `outline: none` chỉ cho focus programmatic, không tắt cho bàn phím), hoặc thông báo tên trang mới qua một `aria-live="polite"` route announcer (Next.js App Router có sẵn).
- **Thông báo toast và lỗi async**: dùng **`aria-live="polite"`** (`role="status"`) cho thông báo không khẩn cấp (ví dụ "Đã lưu thay đổi") để screen reader đọc xong câu hiện tại rồi mới đọc; chỉ dùng **`aria-live="assertive"`** (`role="alert"`) cho lỗi nghiêm trọng cần ngắt lời ngay (ví dụ mất phiên đăng nhập, lỗi submit form).
- **Tránh cướp focus (focus stealing)**: với toast tự biến mất hoặc cập nhật dữ liệu nền, **không bao giờ** ép `.focus()` vào toast vì sẽ làm gián đoạn người dùng đang gõ form; với lỗi submit form, đưa focus tới summary lỗi hoặc field lỗi đầu tiên có gắn `aria-invalid="true"` và `aria-describedby`.

**Answer (EN):**
- **The SPA navigation gap**: unlike full page reloads that reset focus to the top and announce the new document title, client-side routing leaves screen-reader users unaware a view changed and can strand focus on `<body>` when old elements unmount.
- **Handling route transitions**: update `document.title` per route and either programmatically move focus to the new page's `<h1 tabIndex={-1}>`/`<main>` landmark or announce the new route via a dedicated `aria-live="polite"` announcer (built into Next.js App Router).
- **Choosing live-region politeness**: use **`aria-live="polite"`** (`role="status"`) for non-urgent updates like "Saved successfully" so screen readers finish speaking first, and reserve **`aria-live="assertive"`** (`role="alert"`) for critical interruptions like session expiry or submission failures.
- **Never steal focus unnecessarily**: transient toasts and background refreshes should announce via live regions without moving focus away from where the user is typing; on form validation failure, move focus intentionally to an error summary or the first invalid field linked with `aria-invalid="true"` and `aria-describedby`.

#### fu-3
**VI:** Công cụ tự động như `axe-core` hay Lighthouse chỉ bắt được một phần lỗi accessibility — quy trình kiểm thử a11y thực tế ở mức Senior gồm những bước nào?
**EN:** Automated tools like `axe-core` or Lighthouse only catch a fraction of accessibility issues — what does a pragmatic Senior a11y QA workflow look like?

**Trả lời:**
- **Giới hạn của automation**: `axe-core` / Lighthouse chỉ phát hiện được khoảng **30–50% lỗi WCAG** (những lỗi đo máy được như thiếu `alt`, sai `aria-*`, contrast thấp), nhưng không thể biết thứ tự `Tab` có hợp lý không, text label có dễ hiểu không, hay modal đóng xong có trả focus về đúng nút mở hay không.
- **Tầng 1 — Shift-left trong dev & CI**: bật `eslint-plugin-jsx-a11y` ngay trong IDE, tích hợp `vitest-axe` / `@axe-core/playwright` trong CI để chặn hồi quy cơ bản, và ưu tiên viết RTL test bằng query ngữ nghĩa (`getByRole`, `getByLabelText`) — nếu không query được bằng role/name thì gần như chắc chắn component đang thiếu a11y.
- **Tầng 2 — Keyboard-only walkthrough**: trước khi merge PR có UI tương tác, bỏ chuột ra và đi trọn luồng bằng `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, phím mũi tên — kiểm tra không bị **keyboard trap** và focus ring luôn nhìn thấy rõ.
- **Tầng 3 — Zoom/Reflow & Screen Reader smoke test**: zoom trình duyệt lên **200%** (và kiểm tra `prefers-reduced-motion`) để đảm bảo text không bị cắt hay tràn ngang, kết hợp test nhanh các luồng quan trọng trên **VoiceOver** (macOS) hoặc **NVDA** (Windows).

**Answer (EN):**
- **Limits of automated scanners**: `axe-core` and Lighthouse only catch roughly **30–50% of WCAG failures** (missing `alt`, invalid ARIA attributes, low contrast); they cannot judge logical `Tab` order, meaningful label copy, or whether closing a modal restores focus to its trigger.
- **Layer 1 — Shift-left in IDE and CI**: enforce `eslint-plugin-jsx-a11y`, run `@axe-core/playwright` or `vitest-axe` in CI to block regressions, and write RTL tests with accessible queries (`getByRole`, `getByLabelText`) so broken semantics fail tests automatically.
- **Layer 2 — Keyboard-only walkthrough**: unplug the mouse on every interactive PR and traverse the entire flow with `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, and arrow keys — verifying visible focus rings and zero keyboard traps.
- **Layer 3 — Zoom/reflow and screen-reader smoke tests**: check **200% browser zoom** and `prefers-reduced-motion` support to ensure clean reflow without clipped text, then spot-check critical flows in **VoiceOver** or **NVDA**.

---

### fe-012
<!-- meta: level=senior; tags=react,state-management -->
**VI:** So sánh các giải pháp state management: Context API, Redux, Zustand, Jotai/Recoil. Khi nào chọn giải pháp nào?
**EN:** Compare state management solutions: Context API, Redux, Zustand, Jotai/Recoil.

**Trả lời chi tiết:**
- **Context API**: built-in React, không cần thêm dependency. Vấn đề chính: **mọi consumer của 1 Context đều re-render khi value đổi**, bất kể consumer chỉ dùng 1 phần nhỏ của value đó (không có "selector" built-in để subscribe chọn lọc) — với state thay đổi **thường xuyên** (ví dụ mouse position, input realtime), Context dễ gây re-render tràn lan hiệu năng kém. Phù hợp nhất cho state **ít thay đổi**: theme, locale, auth user info, feature flags.
- **Redux (với Redux Toolkit)**: store tập trung, **predictable** nhờ pattern action → reducer thuần (pure function) → state mới, dễ debug nhờ **Redux DevTools** (time-travel debugging, xem lại từng action đã dispatch). Middleware (`redux-thunk`, `redux-saga`) xử lý side-effect/async phức tạp (ví dụ saga quản lý luồng nhiều async action phụ thuộc nhau). RTK (Redux Toolkit) đã giảm hẳn boilerplate so với Redux cổ điển (`createSlice` tự sinh action + reducer, dùng Immer nên viết "mutate" được mà vẫn immutable dưới nền). Phù hợp app lớn, nhiều team, cần traceability/audit state thay đổi rõ ràng.
- **Zustand**: store nhỏ gọn, API tối giản (`create((set) => ({...}))`), **không cần Provider** bọc toàn app, re-render **chọn lọc** nhờ mỗi component tự `useStore(state => state.someField)` — chỉ re-render khi đúng field đó đổi, không phải toàn bộ store đổi. Ít boilerplate hơn Redux rất nhiều, phù hợp project vừa/nhỏ tới lớn mà không cần hết sức mạnh middleware ecosystem của Redux.
- **Jotai/Recoil (atomic state)**: chia state thành nhiều **atom** độc lập nhỏ, component subscribe đúng atom nó cần — tối ưu re-render tốt hơn Context (vì về bản chất mỗi atom là 1 subscription riêng, không gộp chung 1 value lớn), đặc biệt lợi khi có **nhiều piece state nhỏ phân tán** khắp UI (form với nhiều field độc lập, mỗi field 1 atom) mà không muốn tạo 1 "god store" theo kiểu Redux.
- **Bảng quyết định nhanh**: state tĩnh/ít đổi, ít chỗ dùng → Context. App lớn, nhiều người maintain, cần devtools mạnh/audit trail → Redux Toolkit. Muốn nhẹ, nhanh setup, không cần ecosystem middleware → Zustand. State phân tán nhiều atom nhỏ độc lập (form phức tạp, dashboard nhiều widget độc lập) → Jotai/Recoil. Server state (data từ API, cache, refetch) nên dùng **React Query/TanStack Query** hoặc SWR riêng, **không nên** nhồi vào Redux/Zustand — đây là loại state khác hẳn (có khái niệm stale, cache invalidation, background refetch) mà các thư viện client state thông thường không được thiết kế để xử lý tốt.

**Detailed answer (EN):**
- **Context API**: built into React with zero extra dependencies. Main limitation: **every consumer of a Context re-renders whenever its value changes**, even if a consumer only uses one small property (there is no built-in selector mechanism). For **high-frequency** updates (e.g., mouse coordinates, real-time typing), Context triggers widespread unnecessary re-renders. Best suited for **low-frequency** global values like theme, locale, authenticated user info, and feature flags.
- **Redux (with Redux Toolkit)**: centralized, **predictable** store following unidirectional `action → pure reducer → next state`, backed by **Redux DevTools** (time-travel debugging and full action history inspection). Middleware (`redux-thunk`, `redux-saga`) handles complex async workflows and side-effect orchestration. Modern RTK eliminates classic Redux boilerplate (`createSlice` generates actions and reducers together and uses Immer under the hood so you can write immutable updates with mutative syntax). Ideal for large, multi-team applications that need strict conventions and state auditability.
- **Zustand**: lightweight store with a minimal API (`create((set) => ({...}))`), **no root Provider** required, and **selective subscriptions** via `useStore(state => state.someField)` — components re-render only when their selected slice changes. Far less boilerplate than Redux, scaling cleanly from small projects to large apps that don't need Redux's heavy middleware ecosystem.
- **Jotai / Recoil (atomic state)**: models state as small, independent **atoms** that components subscribe to individually. This avoids Context's coarse re-render problem (each atom acts as its own fine-grained subscription) and shines when you have **many independent, distributed UI state pieces** (e.g., complex forms or multi-widget dashboards) without wanting a monolithic store.
- **Quick decision guide**: low-frequency/static global values → Context. Large multi-team apps needing strong devtools/audit trails → Redux Toolkit. Fast, minimal setup without a heavy middleware ecosystem → Zustand. Many granular, interdependent UI state atoms → Jotai/Recoil. Crucially, **server state** (API data, caching, refetching) belongs in **React Query / TanStack Query** or **SWR** rather than Redux/Zustand — server state involves staleness, cache invalidation, and background syncing that client-state libraries aren't built to manage cleanly.

**Follow-up:**

#### fu-1
**VI:** Vì sao không nên đưa server state (dữ liệu fetch từ API) vào Redux/Zustand giống client state thông thường?
**EN:** Why shouldn't API-fetched server state be stored in Redux or Zustand the same way as regular client state?

**Trả lời:**
- **Bản chất sở hữu khác nhau**: client state (theme, modal mở/đóng, draft form) do trình duyệt sở hữu hoàn toàn và luôn đồng bộ; còn **server state** chỉ là **bản snapshot cache tạm thời** của dữ liệu có thể đã bị người khác hoặc backend thay đổi từ lúc fetch.
- **Các bài toán đặc thù của server state**: cache theo query key, phân biệt `staleTime` vs `gcTime`, tự động **deduplicate** nhiều component cùng gọi 1 endpoint, **background refetch** khi focus lại tab hoặc reconnect mạng, pagination/infinite scroll, và retry theo exponential backoff.
- **Optimistic updates & rollback**: thư viện chuyên biệt như **TanStack Query / SWR / RTK Query** có sẵn lifecycle chuẩn (`onMutate` → rollback trong `onError` → `invalidateQueries` trong `onSettled`) giúp cập nhật UI tức thì mà không rò rỉ bug race condition.
- Tách server state sang TanStack Query/SWR thường cắt giảm **60–80% boilerplate** trong Redux/Zustand, để client store thực sự gọn nhẹ chỉ chứa UI/app state cục bộ.

**Answer (EN):**
- **Different ownership model**: client state (active tab, open modal, unsaved draft) is synchronously owned by the browser, whereas **server state** is merely a **cached snapshot** of remote truth that can become stale at any moment.
- **Server-state lifecycle concerns**: keyed caching, `staleTime` vs garbage-collection retention, automatic **request deduplication** across mounted components, **background refetching** on window focus/reconnect, pagination, and backoff retries.
- **Safe optimistic updates**: dedicated tools like **TanStack Query, SWR, or RTK Query** provide structured optimistic-update and rollback hooks (`onMutate`/`onError`/`invalidateQueries`) without hand-rolling race-prone reducer flags.
- Offloading server state typically eliminates **60–80% of client-store boilerplate**, keeping Redux or Zustand focused strictly on genuine client UI state.

#### fu-2
**VI:** **URL state** (search params, route params) đóng vai trò gì trong kiến trúc state frontend, và những loại state nào nên đặt lên URL thay vì lưu trong store?
**EN:** Where does **URL state** (search params, route params) fit in frontend state architecture, and what state belongs in the URL rather than a client store?

**Trả lời:**
- **Single source of truth cho trạng thái điều hướng & truy vấn**: các state như filter danh sách, từ khóa search, sắp xếp (`sort`), phân trang (`page`), tab đang chọn, hoặc ID item đang mở trong drawer nên nằm trên **URL search params** (ví dụ `?status=active&page=2&sort=created_desc`).
- **Lợi ích UX vượt trội**: người dùng có thể **copy link chia sẻ** đúng trạng thái màn hình cho đồng nghiệp, **bookmark**, **refresh trang không mất bộ lọc**, và nút **Back/Forward** của trình duyệt hoạt động tự nhiên mà không cần code lịch sử thủ công.
- **Tích hợp mượt với SSR & Server Components**: trong Next.js App Router, server đọc trực tiếp `searchParams` để query đúng trang dữ liệu ngay từ HTML đầu tiên — điều mà state nằm trong Zustand/Context hoàn toàn không làm được.
- **Lưu ý triển khai**: parse/validate search params bằng schema (như `nuqs` hoặc Zod) để có type-safety và fallback an toàn khi URL bị sửa tay, dùng `router.replace` thay vì `push` cho ô search gõ liên tục để không làm rác browser history, và không bao giờ đưa dữ liệu nhạy cảm (PII/token) lên URL.

**Answer (EN):**
- **Natural source of truth for view & query state**: list filters, search queries, sorting (`sort`), pagination (`page`), active tabs, and selected item IDs belong in **URL search params** (`?status=active&page=2`) rather than volatile JS memory.
- **Major UX wins for free**: views become **shareable by link**, bookmarkable, resilient to page reloads, and natively wired into browser **Back/Forward** navigation.
- **First-class SSR/RSC compatibility**: in frameworks like Next.js App Router, the server reads `searchParams` on the first request and renders the exact filtered view immediately — something client-only stores cannot do.
- **Production guardrails**: validate/parse params with typed helpers (`nuqs` or Zod), use history `replace` (not `push`) for keystroke filters so Back doesn't trap users, and never put PII or tokens in query strings.

#### fu-3
**VI:** Zustand và Redux tránh được nhược điểm broadcast re-render của Context API nhờ cơ chế nào bên dưới, và lỗi viết selector nào vẫn làm component re-render thừa?
**EN:** How do Zustand and Redux avoid Context API's broadcast re-render issue under the hood, and which common selector mistake still triggers wasted re-renders?

**Trả lời:**
- **External subscription + `useSyncExternalStore`**: thay vì đẩy giá trị qua React Context tree (nơi mọi consumer bị đánh thức mỗi khi `Provider` đổi value), Zustand và React-Redux lưu state ở **external store ngoài React** và đăng ký listener riêng cho từng component thông qua `useSyncExternalStore`.
- **Fine-grained equality check**: khi store thay đổi, thư viện chạy hàm `selector(state)` của từng component và so sánh kết quả mới với kết quả cũ bằng `Object.is` — **chỉ component nào có slice thực sự đổi mới trigger re-render**.
- **Lỗi selector kinh điển (unstable reference)**: viết `useStore(s => ({ user: s.user, theme: s.theme }))` hoặc `useSelector(s => s.items.filter(...))` sẽ trả về **object/array mới ở mọi lần store cập nhật bất kỳ field nào**, làm `Object.is` luôn trả `false` và gây re-render liên tục (thậm chí cảnh báo infinite loop trong React 18+).
- **Cách fix chuẩn**: tách nhiều atomic selector đơn lẻ (`useStore(s => s.user)`), dùng **`useShallow`** trong Zustand khi cần gom nhiều field, hoặc dùng **`createSelector` (Reselect)** trong Redux Toolkit để memoize kết quả derived array/object.

**Answer (EN):**
- **External subscriptions via `useSyncExternalStore`**: rather than propagating state through React Context (which wakes up every consumer whenever the provider value changes), Zustand and React-Redux hold state outside React and subscribe each component individually.
- **Selector-level equality bailouts**: on every store update, each subscriber runs its `selector(state)` and compares the output with `Object.is` — **only components whose selected slice actually changed schedule a re-render**.
- **Classic selector pitfall (fresh references)**: returning a newly allocated object or derived array (`useStore(s => ({ a: s.a, b: s.b }))` or `s.items.filter(...)`) fails `Object.is` on every store mutation, causing constant wasted renders (or `useSyncExternalStore` infinite-loop warnings).
- **Clean fixes**: subscribe to atomic primitives separately, wrap multi-field selectors with Zustand's **`useShallow`**, or memoize derived selectors with **`createSelector` (Reselect)** in Redux Toolkit.

---

### fe-013
<!-- meta: level=senior; tags=javascript,this -->
**VI:** Giải thích `this` binding trong JavaScript. Sự khác nhau giữa arrow function và function thường về `this`?
**EN:** Explain `this` binding in JavaScript. Arrow function vs regular function?

**Trả lời chi tiết:**
- **Function thường**: giá trị `this` được xác định **lúc gọi** (call site), không phải lúc định nghĩa — 4 quy tắc theo độ ưu tiên: `new Foo()` → `this` là instance mới; `fn.call(obj)`/`fn.apply(obj)`/`fn.bind(obj)` → `this` là `obj` được chỉ định; gọi như method `obj.method()` → `this` là `obj`; gọi độc lập `fn()` → `this` là `undefined` (strict mode) hoặc `globalThis` (non-strict, sloppy mode).
- **Arrow function**: **không có `this` riêng của chính nó** — nó lấy `this` từ **lexical scope bao ngoài** tại thời điểm **định nghĩa** (giống cách closure hoạt động với biến thường), và **cố định vĩnh viễn** — `call`/`apply`/`bind` không đổi được `this` của arrow function.
- **Bug kinh điển trước khi có arrow function/class field**: method của class component React (trước hooks) khi truyền làm callback (`onClick={this.handleClick}`) sẽ **mất `this`** vì nó được gọi độc lập (không phải `this.handleClick()`) — bên trong `handleClick`, `this` sẽ là `undefined`.
  ```jsx
  class Button extends React.Component {
    handleClick() { console.log(this.props); } // this bị mất khi truyền làm callback
    render() { return <button onClick={this.handleClick}>Click</button>; } // lỗi
  }
  ```
  **2 cách fix phổ biến**: `onClick={this.handleClick.bind(this)}` (bind thủ công trong render, hoặc tốt hơn là bind 1 lần trong constructor), hoặc dùng **arrow function làm class field** (`handleClick = () => { console.log(this.props); }`) — vì arrow function lấy `this` lexical từ scope của class instance lúc định nghĩa, không bị mất khi truyền đi làm callback.
- **Trong React Hooks hiện đại**: vấn đề này gần như biến mất vì function component không có khái niệm `this` — mọi closure (state, props) được "chụp" tự nhiên qua từng lần gọi function component, không cần bind gì cả.
- **`this` trong arrow function ở top-level module**: vì không có function bao ngoài, `this` sẽ là `undefined` (trong ES module) hoặc giá trị `this` của module scope tùy environment — không nên dùng arrow function cho method cần `this` linh hoạt (ví dụ cần được gọi với `obj.call(otherObj)` để đổi context có chủ đích).

**Detailed answer (EN):**
- **Regular functions**: `this` is determined dynamically at the **call site**, not where the function is defined — governed by four precedence rules:
  1. `new Foo()` → `this` is the newly constructed instance.
  2. Explicit binding via `fn.call(obj)` / `fn.apply(obj)` / `fn.bind(obj)` → `this` is `obj`.
  3. Method invocation `obj.method()` → `this` is `obj`.
  4. Standalone call `fn()` → `this` is `undefined` in strict mode or `globalThis` in non-strict (sloppy) mode.
- **Arrow functions**: **have no `this` of their own** — they capture `this` from the **enclosing lexical scope** at **definition time** (just like closures capture variables), and it is **permanently fixed**: `call`, `apply`, and `bind` cannot override an arrow function's `this`.
- **Classic React class-component bug** (before hooks/class fields): passing a class method directly as a callback (`onClick={this.handleClick}`) **loses `this`** because the event handler invokes it as a standalone function rather than `this.handleClick()`, making `this` evaluate to `undefined` inside `handleClick`:
  ```jsx
  class Button extends React.Component {
    handleClick() { console.log(this.props); } // `this` is lost when passed as a callback
    render() { return <button onClick={this.handleClick}>Click</button>; } // runtime error
  }
  ```
  **Two standard fixes**: bind explicitly (`this.handleClick = this.handleClick.bind(this)` once in the constructor — preferred over binding inside `render`), or define the method as an **arrow function class field** (`handleClick = () => { console.log(this.props); }`), which lexically binds `this` to the class instance at creation time.
- **In modern React Hooks**: this entire class of bugs largely disappears because function components have no `this` — state and props are captured naturally via closures on each render without manual binding.
- **Arrow functions at module top level**: with no enclosing function scope, `this` is `undefined` in ES modules (or module-scoped depending on the runtime). Avoid arrow functions for object methods that intentionally rely on dynamic `this` (e.g., methods invoked via `fn.call(otherObj)`).

**Follow-up:**

#### fu-1
**VI:** Viết ví dụ dùng `bind` để tạo partial application (currying đơn giản), giải thích hành vi bên dưới và khi nào nên dùng arrow function thay thế?
**EN:** Show an example of using `bind` for partial application, explain how it behaves under the hood, and discuss when an arrow function is a better choice.

**Trả lời:**
- `bind(thisArg, ...presetArgs)` trả về một **hàm mới (bound function)** khóa vĩnh viễn cả `this` lẫn các tham số đầu tiên:
  ```js
  function calculatePrice(taxRate, discount, amount) {
    return amount * (1 - discount) * (1 + taxRate);
  }
  const calcVNPrice = calculatePrice.bind(null, 0.1, 0.05);
  calcVNPrice(1000); // 1045
  ```
- **Hard binding không thể ghi đè**: một khi đã tạo bằng `bind`, gọi `.call()` hay `.apply()` lên hàm bound đó **không thể đổi lại `this`** (ngoại lệ duy nhất là gọi với toán tử `new`, khi đó `this` trỏ tới instance mới tạo nhưng các `presetArgs` vẫn được giữ nguyên).
- **Cẩn thận với `bind` trong React render**: gọi `onClick={handleClick.bind(null, item.id)}` trực tiếp trong JSX tạo ra function reference mới ở mọi render (tương tự inline arrow function), có thể phá vỡ `React.memo` ở component con nếu không chú ý.
- **Khi nào ưu tiên arrow closure**: trong JS/TS hiện đại, `(amount: number) => calculatePrice(0.1, 0.05, amount)` thường **dễ đọc hơn và giữ TypeScript type inference tốt hơn** `bind(null, ...)` (vốn cần `strictBindCallApply` và khó nhìn ra vị trí tham số khi bỏ qua `this`).

**Answer (EN):**
- `bind(thisArg, ...presetArgs)` returns a **new bound function** that permanently locks both `this` and any leading arguments:
  ```js
  function calculatePrice(taxRate, discount, amount) {
    return amount * (1 - discount) * (1 + taxRate);
  }
  const calcVNPrice = calculatePrice.bind(null, 0.1, 0.05);
  calcVNPrice(1000); // 1045
  ```
- **Hard binding cannot be overridden**: calling `.call()` or `.apply()` on an already-bound function **will not change its `this`** (the sole exception is invocation with `new`, which binds `this` to the new instance while keeping `presetArgs`).
- **React render caveat**: calling `handleClick.bind(null, id)` inline in JSX allocates a new function reference on every render just like an inline arrow function, breaking shallow prop checks on `React.memo` children.
- **Prefer arrow closures in modern TS**: `(amount: number) => calculatePrice(0.1, 0.05, amount)` is usually clearer to read and plays more naturally with TypeScript inference than `bind(null, ...)`.

#### fu-2
**VI:** Thứ tự ưu tiên chính xác giữa 4 quy tắc binding `this` (`new`, explicit, implicit, default) là gì, và `'use strict'` thay đổi điều gì?
**EN:** What is the exact precedence order among the 4 `this` binding rules (`new`, explicit, implicit, default), and what does `'use strict'` change?

**Trả lời:**
- Thứ tự ưu tiên từ cao xuống thấp cho regular function: **1. `new` binding** (`new Foo()` tạo object mới làm `this`) **> 2. Explicit binding** (`call` / `apply` / `bind`) **> 3. Implicit binding** (`obj.fn()` gắn `this = obj`) **> 4. Default binding** (gọi đứng một mình `fn()`).
- **Tác động của `'use strict'` (và mặc định trong ES Modules / `class`)**: ở Default binding, sloppy mode gán `this = globalThis` (`window`), rất nguy hiểm vì dễ âm thầm ghi đè biến toàn cục; trong strict mode, `this` là **`undefined`** để fail-fast ngay bằng `TypeError`.
- **Ngoại lệ của `call`/`apply` trong sloppy vs strict mode**: truyền `null` hoặc `undefined` làm `thisArg` (như `fn.call(null)`) sẽ bị fallback về `globalThis` trong sloppy mode, nhưng giữ nguyên là `null`/`undefined` trong strict mode.
- **Arrow function đứng ngoài cả 4 quy tắc trên**: `this` của arrow function hoàn toàn cố định theo lexical scope lúc định nghĩa — không thể đổi bằng `call`/`apply`/`bind`, và gọi `new` trên arrow function sẽ ném `TypeError: ... is not a constructor`.

**Answer (EN):**
- Precedence from highest to lowest for regular functions: **1. `new` binding** (`new Foo()`) **> 2. Explicit binding** (`call`/`apply`/`bind`) **> 3. Implicit binding** (`obj.fn()`) **> 4. Default binding** (standalone `fn()`).
- **Effect of `'use strict'` (and ES Modules / classes by default)**: under default binding, sloppy mode binds `this` to `globalThis`/`window` (risking accidental global mutations), whereas strict mode binds `this` to **`undefined`** so bugs fail fast with a `TypeError`.
- **`null`/`undefined` with `call`/`apply`**: passing `null` or `undefined` as `thisArg` substitutes `globalThis` in sloppy mode, while strict mode preserves the literal `null`/`undefined`.
- **Arrow functions bypass all four rules**: they permanently capture lexical `this` at definition time — `call`/`apply`/`bind` silently ignore `thisArg`, and invoking an arrow function with `new` throws a `TypeError`.

#### fu-3
**VI:** Ngay cả khi không còn dùng React Class Components, những tình huống thực tế nào trong JS/TS hiện đại vẫn hay bị lỗi mất `this`?
**EN:** Even without React Class Components, where do `this`-binding bugs still bite engineers in modern JavaScript/TypeScript?

**Trả lời:**
- **Tách method khỏi instance class/SDK/DOM API**: viết `const { send } = apiClient; send(payload);` hoặc `emitter.on('msg', service.handleMessage)` làm mất receiver `this` (trở thành `undefined` trong ES module), gây lỗi `Cannot read properties of undefined` — cũng hay gặp khi destructure `const { querySelector } = document;`.
- **Dùng arrow function làm method trong object literal**: `const counter = { count: 0, inc: () => { this.count++; } }` — vì object literal **không tạo lexical function scope**, `this` trỏ ra ngoài (`undefined` trong module) chứ không phải `counter`.
- **DOM event listener truyền thống & `this`**: với `button.addEventListener('click', function() { ... })`, `this` là `event.currentTarget`, nhưng nếu đổi sang arrow function mà vẫn dùng `this` sẽ hỏng; best practice hiện đại là luôn đọc `event.currentTarget` tường minh thay vì dựa vào `this`.
- **`Proxy` kết hợp class private field / getter**: trong `get(target, prop, receiver)` trap của `Proxy`, phải dùng `Reflect.get(target, prop, receiver)` (hoặc bind method nếu truy cập `#privateField`) để đảm bảo `this` bên trong getter/method trỏ đúng đối tượng.

**Answer (EN):**
- **Detaching methods from class, SDK, or DOM instances**: destructuring `const { send } = apiClient` or passing `emitter.on('msg', service.handle)` drops the receiver (`this` becomes `undefined` in ES modules) — the same reason `const { querySelector } = document` throws `Illegal invocation`.
- **Arrow methods on object literals**: writing `const counter = { count: 0, inc: () => { this.count++; } }` fails because object literals do not create a lexical function scope, so `this` captures the enclosing module scope (`undefined`).
- **DOM event listeners**: regular listener callbacks receive `this === event.currentTarget`, which breaks if refactored to an arrow function; modern code should always read `event.currentTarget` explicitly instead of relying on `this`.
- **`Proxy` traps with getters and `#private` fields**: `Proxy` `get` traps should forward via `Reflect.get(target, prop, receiver)` (and bind methods accessing native slots or `#private` fields to `target`) so internal `this` checks don't throw.

---

### fe-014
<!-- meta: level=senior; tags=css,layout -->
**VI:** Giải thích CSS Flexbox vs Grid. Khi nào nên dùng Flexbox, khi nào nên dùng Grid?
**EN:** Explain CSS Flexbox vs Grid. When to use each?

**Trả lời chi tiết:**
- **Flexbox — layout 1 chiều**: sắp xếp item theo 1 hướng chính (row **hoặc** column tại 1 thời điểm), tối ưu cho việc **phân bố không gian và align** giữa các item trong 1 hàng/cột — ví dụ navbar (logo trái, menu giữa, avatar phải dùng `justify-content: space-between`), button group, center 1 element theo cả 2 trục (`display:flex; align-items:center; justify-content:center`). `flex-grow`/`flex-shrink`/`flex-basis` cho phép item tự co giãn linh hoạt theo không gian còn lại.
- **Grid — layout 2 chiều**: định nghĩa cả **row và column đồng thời** trong 1 hệ lưới, item có thể đặt chính xác vào ô cụ thể (`grid-column: 2 / 4`) hoặc dùng `grid-template-areas` để đặt tên vùng layout dễ đọc — tối ưu cho layout tổng thể trang phức tạp: dashboard với nhiều panel kích thước khác nhau, card grid responsive tự động (`grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` — tự tính số cột theo không gian, không cần media query thủ công cho từng breakpoint).
- **Kết hợp thực tế phổ biến**: dùng **Grid cho layout tổng** của page/section (header - sidebar - main - footer), và **Flexbox cho alignment bên trong từng cell/component** (căn giữa nội dung trong 1 card, phân bố icon + text trong 1 button) — đây là pattern chuẩn trong hầu hết design system hiện đại.
- **Dấu hiệu nhận biết nên dùng cái nào khi phân vân**: nếu cần kiểm soát **cả hàng và cột cùng lúc** một cách rõ ràng (item A nằm đúng dòng 2 cột 3) → Grid. Nếu chỉ cần sắp xếp 1 dãy item theo 1 hướng và để chúng tự co giãn theo nội dung/không gian còn lại → Flexbox — thường đơn giản hơn và đủ dùng cho phần lớn component nhỏ.
- **`gap` property**: cả Flexbox và Grid đều hỗ trợ `gap` (và `row-gap`/`column-gap`) để tạo khoảng cách đều giữa item mà không cần margin thủ công (tránh vấn đề margin thừa ở item đầu/cuối).

**Detailed answer (EN):**
- **Flexbox — one-dimensional layout**: arranges items along a single primary axis (a row **or** a column at a time), excelling at **space distribution and alignment** within a single track — e.g., navbars (logo left, menu center, avatar right with `justify-content: space-between`), button groups, and dead-simple two-axis centering (`display: flex; align-items: center; justify-content: center`). `flex-grow`, `flex-shrink`, and `flex-basis` let items expand or contract fluidly based on remaining space.
- **CSS Grid — two-dimensional layout**: defines **both rows and columns simultaneously** in a unified grid system. Items can be placed into exact coordinates (`grid-column: 2 / 4`) or readable named regions via `grid-template-areas`. Ideal for complex page-level layouts: multi-panel dashboards with varying spans, or auto-responsive card grids (`grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` — automatically computes how many columns fit without manual media-query breakpoints).
- **Standard real-world pairing**: use **Grid for macro page/section structure** (header, sidebar, main content, footer) and **Flexbox for micro alignment inside individual cells or components** (centering content inside a card, spacing an icon and label inside a button). Most modern design systems combine both this way.
- **Quick decision heuristic**: if you need explicit alignment across **both rows and columns at once** (e.g., placing Item A precisely in row 2, column 3), choose Grid. If you are laying out a single flow of items that should size or distribute naturally along one axis, choose Flexbox — it's usually simpler and sufficient for most small UI components.
- **The `gap` property**: both Flexbox and Grid support `gap` (along with `row-gap` and `column-gap`), giving clean, consistent spacing between items without manual margin hacks on first/last children.

**Follow-up:**

#### fu-1
**VI:** Xây dựng responsive card grid không cần media query bằng `repeat(auto-fit, minmax(240px, 1fr))` — phân biệt `auto-fit` vs `auto-fill` và lỗi overflow trên màn hình hẹp dưới `240px` xử lý ra sao?
**EN:** When building a media-query-free responsive card grid with `repeat(auto-fit, minmax(240px, 1fr))`, what is the difference between `auto-fit` and `auto-fill`, and how do you avoid overflow on screens narrower than `240px`?

**Trả lời:**
- Công thức chuẩn an toàn mọi kích thước màn hình:
  ```css
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    gap: 16px;
  }
  ```
- **`auto-fit` vs `auto-fill`** chỉ khác nhau khi container **rộng hơn tổng số item hiện có** (ví dụ container đủ 4 cột nhưng chỉ có 2 card): `auto-fit` **thu gọn (collapse)** 2 track rỗng về `0px` để 2 card giãn đều chiếm hết chiều ngang (`1fr`), còn `auto-fill` **giữ nguyên** 2 track rỗng nên 2 card chỉ chiếm nửa bên trái (giữ kích thước đồng nhất với hàng đầy đủ).
- **Bẫy overflow trên màn hình rất nhỏ**: nếu viết cứng `minmax(240px, 1fr)` mà container hẹp hơn `240px` (ví dụ sidebar nhỏ hoặc màn hình fold/zoom 200%), cột vẫn ép tối thiểu `240px` gây tràn ngang (horizontal scroll).
- **Cách fix triệt để**: thay `240px` bằng `min(240px, 100%)` để khi container nhỏ hơn `240px`, track tự hạ mức tối thiểu xuống `100%` container — không bao giờ tràn ngang mà vẫn không cần 1 dòng `@media` nào.

**Answer (EN):**
- The overflow-safe, zero-media-query grid recipe:
  ```css
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    gap: 16px;
  }
  ```
- **`auto-fit` vs `auto-fill`** diverges when there are **fewer items than available column tracks** (e.g., 2 cards in a 4-column-wide container): `auto-fit` **collapses** the empty tracks to `0` so the 2 cards stretch to fill the row, whereas `auto-fill` **preserves** empty tracks so cards keep consistent column widths.
- **Narrow-container overflow trap**: writing plain `minmax(240px, 1fr)` forces every column to be at least `240px` even inside a narrower sidebar or at 200% zoom, triggering unwanted horizontal scrollbars.
- **Clean safeguard**: wrapping the floor in `min(240px, 100%)` caps the minimum track width at `100%` of the container whenever space drops below `240px`, keeping it fluid without any `@media` rules.

#### fu-2
**VI:** Vì sao flex item hoặc grid item đôi khi không chịu co lại mà tràn ra khỏi container (làm hỏng `text-overflow: ellipsis` hoặc bảng rộng), và `min-width: 0` khắc phục bằng cơ chế gì?
**EN:** Why do Flexbox or Grid children sometimes refuse to shrink and overflow their container (breaking `text-overflow: ellipsis`), and how does `min-width: 0` fix it?

**Trả lời:**
- **Nguyên nhân gốc trong spec CSS**: mặc định, mọi Flex item (theo trục chính) và Grid item đều có **`min-width: auto`** (và `min-height: auto`), khiến trình duyệt tính kích thước tối thiểu bằng `min-content` của nội dung bên trong (ví dụ chuỗi URL dài không khoảng trắng hoặc `white-space: nowrap`).
- **Hệ quả rất hay gặp**: bạn đặt `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` lên thẻ text bên trong flex/grid child, nhưng thay vì cắt dấu `...`, cả cột phình to ra đẩy vỡ layout vì flex/grid child từ chối co nhỏ hơn nội dung text.
- **Trong Flexbox**: thêm **`min-width: 0`** (hoặc `overflow: hidden`) lên chính **flex item** (và các flex wrapper trung gian trên đường từ container xuống thẻ text) để cho phép item co xuống nhỏ hơn `min-content`.
- **Trong CSS Grid**: cột định nghĩa bằng `1fr` thực chất là viết tắt của **`minmax(auto, 1fr)`** (vẫn bị `min-content` chặn dưới); đổi sang **`minmax(0, 1fr)`** hoặc đặt `min-width: 0` trên grid item sẽ cho phép track co mượt mà và `ellipsis` hoạt động ngay.

**Answer (EN):**
- **Root cause in the CSS spec**: Flex items (along the main axis) and Grid items default to **`min-width: auto`** (and `min-height: auto`), which sets their minimum size to their content's `min-content` width (e.g., an unbroken URL or `white-space: nowrap` text).
- **Common symptom**: applying `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` inside a flex or grid child fails to truncate — instead, the column expands past its container and breaks the layout.
- **Flexbox fix**: add **`min-width: 0`** (or `overflow: hidden`) directly on the **flex item** (and any intermediate flex wrappers) so it is allowed to shrink below its intrinsic `min-content` size.
- **Grid fix**: a `1fr` track actually expands to **`minmax(auto, 1fr)`**; changing the track to **`minmax(0, 1fr)`** (or setting `min-width: 0` on the grid item) restores proper shrinking and truncation.

#### fu-3
**VI:** CSS `subgrid` giải quyết vấn đề kinh điển nào trong layout card grid, và khi nào nên kết hợp Grid/Flexbox với Container Queries (`@container`)?
**EN:** What classic layout problem does CSS `subgrid` solve for card grids, and when should you combine Grid/Flexbox with Container Queries (`@container`)?

**Trả lời:**
- **Bài toán kinh điển của card grid**: khi một hàng gồm 3 card có tiêu đề dài ngắn khác nhau (1 dòng vs 3 dòng), phần mô tả và nút CTA ở chân card sẽ bị lệch hàng nếu mỗi card tự chia layout độc lập — vì Grid cha chỉ căn chỉnh trực tiếp **direct children** chứ không căn được phần tử cháu bên trong.
- **CSS `subgrid` giải quyết triệt để**: đặt card chiếm 3 hàng (`grid-row: span 3`) với `display: grid; grid-template-rows: subgrid;` — các card anh em giờ **chia sẻ chung track hàng của Grid cha**, giúp mọi tiêu đề, body, và footer tự động thẳng tắp theo chiều ngang kể cả khi độ dài nội dung khác nhau.
- **Container Queries (`@container`) thay đổi tư duy responsive component**: thay vì viết `@media (min-width: 768px)` dựa trên kích thước cả màn hình (dễ vỡ khi cùng 1 `<ProductCard />` nằm lúc ở main column rộng, lúc ở sidebar hẹp), bạn gắn `container-type: inline-size` lên wrapper cha và để component tự đổi từ layout dọc sang ngang dựa trên **chính độ rộng vùng chứa của nó**.
- **Kết hợp lý tưởng**: dùng **Grid + `subgrid`** cho cấu trúc thẳng hàng ở tầng macro, và **`@container` + Flexbox** bên trong từng card/widget để tạo các component thực sự tái sử dụng độc lập với ngữ cảnh trang.

**Answer (EN):**
- **The misaligned-cards problem**: in a multi-column card grid, one card with a three-line title pushes its description and footer button out of alignment with sibling cards because a parent Grid only aligns its direct children, not grandchildren.
- **How `subgrid` solves it**: make each card span three rows (`grid-row: span 3`) with `display: grid; grid-template-rows: subgrid;` so sibling cards **share the parent grid's row tracks**, keeping every header, body, and footer perfectly aligned across the row.
- **Container Queries (`@container`) for truly reusable components**: instead of viewport `@media` queries that break when a `<ProductCard />` is dropped into a narrow sidebar vs a wide main column, set `container-type: inline-size` on the parent slot so the component adapts to **its own container's width**.
- **Ideal pairing**: use **Grid + `subgrid`** for aligned macro layouts and **`@container` + Flexbox** inside individual cards or widgets for context-independent responsiveness.

---

### fe-015
<!-- meta: level=senior; tags=typescript,generics,react -->
**VI:** Giải thích TypeScript Generics. Cho ví dụ viết 1 custom hook `useFetch<T>` dùng generic.
**EN:** Explain TypeScript Generics. Example of a `useFetch<T>` custom hook.

**Trả lời chi tiết:**
- Generic cho phép viết function/type/class **tái sử dụng cho nhiều kiểu dữ liệu khác nhau** mà vẫn giữ **type-safety đầy đủ** — khác với dùng `any` (mất hoàn toàn type checking, IDE không gợi ý/không bắt lỗi) hoặc viết lại hàm riêng cho từng type cụ thể (duplicate code).
- **Ví dụ `useFetch<T>`**:
  ```ts
  interface FetchState<T> {
    data: T | null;
    loading: boolean;
    error: Error | null;
  }

  function useFetch<T>(url: string): FetchState<T> {
    const [state, setState] = useState<FetchState<T>>({ data: null, loading: true, error: null });

    useEffect(() => {
      let cancelled = false;
      fetch(url)
        .then(res => res.json())
        .then((data: T) => { if (!cancelled) setState({ data, loading: false, error: null }); })
        .catch((error: Error) => { if (!cancelled) setState({ data: null, loading: false, error }); });
      return () => { cancelled = true; };
    }, [url]);

    return state;
  }

  // Dùng: caller chỉ định T là shape dữ liệu trả về
  interface User { id: number; name: string; }
  const { data, loading } = useFetch<User>('/api/user/1');
  // data có type `User | null` — TypeScript tự check data.name hợp lệ, data.foo sẽ báo lỗi compile
  ```
- **Generic constraint** (`<T extends object>` hoặc `<T extends { id: number }>`): giới hạn `T` phải thỏa 1 shape nhất định, cho phép hàm generic **truy cập an toàn** 1 số field chung mà vẫn giữ linh hoạt cho phần còn lại. Ví dụ: `function getById<T extends { id: number }>(items: T[], id: number): T | undefined { return items.find(i => i.id === id); }` — đảm bảo mọi `T` truyền vào đều có `id`, không cần biết `T` là `User` hay `Product`.
- **Default generic parameter**: `function useFetch<T = unknown>(url: string)` — nếu caller không chỉ định `T`, mặc định là `unknown` (an toàn hơn `any`, buộc phải narrow type trước khi dùng).
- **Nhiều generic parameter**: ví dụ `function useReducer<State, Action>(reducer: (s: State, a: Action) => State, initial: State)` — chính là cách React tự định nghĩa type cho `useReducer` built-in, cho phép TypeScript suy luận đúng type của `state` và `dispatch` dựa theo reducer cụ thể truyền vào.

**Detailed answer (EN):**
- Generics let you write functions, types, and classes that are **reusable across many data types** while preserving **full compile-time type safety** — avoiding both `any` (which disables type checking and IDE autocompletion) and duplicating type-specific implementations.
- **`useFetch<T>` example**:
  ```ts
  interface FetchState<T> {
    data: T | null;
    loading: boolean;
    error: Error | null;
  }

  function useFetch<T>(url: string): FetchState<T> {
    const [state, setState] = useState<FetchState<T>>({ data: null, loading: true, error: null });

    useEffect(() => {
      let cancelled = false;
      fetch(url)
        .then(res => res.json())
        .then((data: T) => { if (!cancelled) setState({ data, loading: false, error: null }); })
        .catch((error: Error) => { if (!cancelled) setState({ data: null, loading: false, error }); });
      return () => { cancelled = true; };
    }, [url]);

    return state;
  }

  // Usage: caller specifies `T` as the expected response shape
  interface User { id: number; name: string; }
  const { data, loading } = useFetch<User>('/api/user/1');
  // `data` is typed as `User | null` — `data?.name` type-checks cleanly, while `data?.foo` is a compile error
  ```
- **Generic constraints** (`<T extends object>` or `<T extends { id: number }>`): restrict `T` to types satisfying a required shape so the generic function can **safely access shared properties** while keeping the rest flexible. Example: `function getById<T extends { id: number }>(items: T[], id: number): T | undefined { return items.find(i => i.id === id); }` — guarantees every `T` has an `id` regardless of whether it's a `User` or a `Product`.
- **Default generic parameters**: `function useFetch<T = unknown>(url: string)` — if the caller omits `T`, it defaults to `unknown` (safer than `any` since consumers must narrow the type before using it).
- **Multiple generic parameters**: e.g., `function useReducer<State, Action>(reducer: (s: State, a: Action) => State, initial: State)` — the same pattern React's built-in `useReducer` uses so TypeScript can infer exact types for both `state` and `dispatch` from the provided reducer.

**Follow-up:**

#### fu-1
**VI:** Generic type inference hoạt động như thế nào — khi nào TypeScript tự suy ra `T`, khi nào không suy ra được, và `NoInfer<T>` (TS 5.4+) dùng để làm gì?
**EN:** How does generic type inference work — when can TypeScript infer `T` automatically, when can't it, and what problem does `NoInfer<T>` (TS 5.4+) solve?

**Trả lời:**
- **Suy luận từ đối số (argument-based inference)**: khi `T` xuất hiện ở vị trí parameter (như `function getById<T extends { id: number }>(items: T[], id: number)`), TypeScript tự rút ra `T` từ kiểu của argument tại call site (`getById(users, 1)` → `T = User`) mà không cần ghi tường minh `<User>`.
- **Khi nào không thể suy luận**: nếu `T` **chỉ xuất hiện ở return type** mà không có trong bất kỳ parameter nào — như chính `useFetch<User>('/api/user/1')` — compiler không có dữ liệu đầu vào để suy luận nên sẽ fallback về `unknown` (hoặc default generic), bắt buộc caller phải truyền `<User>` tường minh hoặc truyền kèm một parser/schema.
- **Contextual typing & literal narrowing**: TypeScript còn có thể suy ngược `T` từ ngữ cảnh gán (ví dụ callback `onChange` trong `<Select options={...} onChange={(v) => ...} />`), và hỗ trợ **`const` type parameter** (`<const T>`) từ TS 5.0 để tự động giữ literal type thay vì nới rộng sang `string`/`number`.
- **`NoInfer<T>` (TS 5.4+)**: ngăn một tham số phụ làm "nhiễu" quá trình suy luận `T` — ví dụ `function createMenu<T extends string>(items: T[], defaultItem: NoInfer<T>)` buộc `T` chỉ được suy ra từ `items`, nhờ đó nếu truyền nhầm `defaultItem` không nằm trong `items` thì TS báo lỗi ngay thay vì âm thầm mở rộng union `T`.

**Answer (EN):**
- **Call-site argument inference**: whenever `T` appears in parameter positions (e.g., `getById<T extends { id: number }>(items: T[], id: number)`), TypeScript infers `T` directly from the passed arguments (`getById(users, 1)` resolves `T = User`) without explicit type arguments.
- **When inference cannot resolve `T`**: if `T` appears **only in the return type** — as in `useFetch<User>('/api/user/1')` — the compiler has no input evidence and falls back to `unknown` (or the default generic), requiring an explicit `<User>` or a typed parser parameter.
- **Contextual typing and `const` type parameters**: TypeScript also flows inferred `T` into sibling callbacks (like `<Select options={...} onChange={v => ...} />`), and TS 5.0's `<const T>` preserves narrow literal types automatically without requiring `as const` at every call site.
- **`NoInfer<T>` (TS 5.4+)**: blocks a secondary parameter from polluting inference — e.g., `createMenu<T extends string>(items: T[], defaultItem: NoInfer<T>)` derives `T` strictly from `items`, flagging an invalid `defaultItem` as a compile error instead of silently widening `T`.

#### fu-2
**VI:** Trong `useFetch<T>`, việc ép kiểu `.then((data: T) => ...)` có lỗ hổng gì ở runtime, và bạn nâng cấp hook này lên chuẩn production ra sao?
**EN:** What is the runtime safety flaw with casting `.then((data: T) => ...)` in `useFetch<T>`, and how would you harden it for production?

**Trả lời:**
- **Type erasure — Generics biến mất hoàn toàn ở runtime**: viết `.then((data: T) => ...)` thực chất chỉ là **type assertion ngầm** (tương đương `as T`); nếu backend đổi schema, trả thiếu field, hoặc trả lỗi HTML/JSON không đúng shape, TypeScript hoàn toàn không biết và app sẽ crash ở runtime (`Cannot read properties of undefined`).
- **Kết hợp Generics với runtime schema validation (Zod/Valibot)**: truyền `schema: z.ZodType<T>` vào hook (`useFetch(url, UserSchema)`) và gọi `schema.parse(json)` — lúc này TypeScript **tự suy luận `T` từ `schema`** (không cần viết `<User>` thủ công) đồng thời bảo đảm dữ liệu runtime 100% khớp kiểu compile-time.
- **Kiểm tra `res.ok` và dùng `AbortController`**: `fetch()` không tự reject với HTTP 4xx/5xx nên phải kiểm tra `if (!res.ok) throw new Error(...)`, và thay cờ `cancelled` đơn thuần bằng `AbortController` để hủy thật kết nối mạng khi `url` đổi hoặc component unmount.
- **Phân biệt trạng thái bằng Discriminated Union**: thay vì `{ data: T | null; loading: boolean; error: Error | null }` (cho phép trạng thái vô lý như `loading: false, data: null, error: null`), dùng union `{ status: 'loading' } | { status: 'error'; error: Error } | { status: 'success'; data: T }` để TypeScript tự narrow `data` thành `T` chắc chắn khi `status === 'success'`.

**Answer (EN):**
- **Type erasure at runtime**: TypeScript generics vanish at compile time, so `.then((data: T) => ...)` is effectively an unchecked `as T` cast — if the API changes shape or returns an error payload, the app silently accepts bad data and crashes later.
- **Pair generics with runtime validation (Zod/Valibot)**: accept `schema: z.ZodType<T>` and run `schema.parse(json)` — TypeScript automatically **infers `T` directly from the schema** while guaranteeing runtime payloads actually match the static contract.
- **Check `res.ok` and cancel with `AbortController`**: `fetch()` does not reject on HTTP 4xx/5xx responses, so check `if (!res.ok)` explicitly and pass an `AbortController` signal to cancel stale in-flight requests on unmount or URL changes.
- **Model state as a Discriminated Union**: replace `{ data: T | null; loading: boolean; error: Error | null }` with `{ status: 'loading' } | { status: 'error'; error: Error } | { status: 'success'; data: T }` so impossible states can't happen and checking `status === 'success'` narrows `data` cleanly to `T`.

#### fu-3
**VI:** Giải thích cách kết hợp `keyof`, indexed access type (`T[K]`), và generic component (ví dụ `<DataTable<T>>`) để xây dựng UI component type-safe tuyệt đối?
**EN:** How do you combine `keyof`, indexed access types (`T[K]`), and generic components (such as `<DataTable<T>>`) to build strictly type-safe UI components?

**Trả lời:**
- **Ràng buộc key hợp lệ với `K extends keyof T`**: thay vì để `accessor: string` dễ gõ sai tên field, khai báo `Column<T, K extends keyof T = keyof T>` cho phép IDE autocomplete đúng các property có trên `T` và báo lỗi compile ngay nếu trường bị đổi tên hoặc xóa.
- **Liên kết kiểu giá trị bằng Indexed Access `T[K]`**: trong định nghĩa cột `{ key: K; render?: (value: T[K], row: T) => React.ReactNode }`, tham số `value` của hàm `render` tự động có kiểu chính xác của field đó (`number` cho `age`, `Date` cho `createdAt`) mà không cần ép kiểu.
- **Xây dựng `<DataTable<T>>` tái sử dụng**: khai báo `function DataTable<T extends { id: string | number }>({ rows, columns }: DataTableProps<T>)` — khi caller truyền `rows={users}`, TypeScript tự suy ra `T = User` cho toàn bộ mảng `columns` đi kèm (lưu ý: với arrow function trong file `.tsx`, cần viết `<T,>` hoặc `<T extends object>` để parser JSX không nhầm `<T>` là thẻ mở).
- **Hiểu về variance (covariance vs contravariance)** cho callback: `rows: readonly T[]` là covariant (đọc ra `T`), còn `onSelect: (row: T) => void` là contravariant (nhận vào `T`); giữ chữ ký hàm bằng cú pháp property `(row: T) => void` thay vì method syntax giúp `strictFunctionTypes` bắt đúng lỗi gán kiểu không an toàn.

**Answer (EN):**
- **Constrain keys with `K extends keyof T`**: instead of typing column accessors as loose `string`, constraining `K extends keyof T` gives exact IDE autocomplete for `T`'s fields and breaks the build immediately if a property is renamed.
- **Link value types via Indexed Access (`T[K]`)**: typing a column as `{ key: K; render?: (value: T[K], row: T) => React.ReactNode }` automatically types `value` to that exact field's type (`number` for `age`, `string` for `email`) with zero manual casts.
- **Generic `<DataTable<T>>` ergonomics**: declaring `function DataTable<T extends { id: string | number }>(props: DataTableProps<T>)` lets TypeScript infer `T = User` from `rows={users}` and propagate it to `columns` (in `.tsx` files, use `<T,>` or `<T extends object>` on arrow functions so the JSX parser doesn't mistake `<T>` for an opening tag).
- **Function variance awareness**: use arrow-property syntax (`onSelect: (row: T) => void`) rather than method syntax (`onSelect(row: T): void`) so `strictFunctionTypes` enforces proper contravariant parameter checking on generic callbacks.
