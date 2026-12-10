---
title: Trending
slug: trending
kind: interview
order: 5
description: Câu hỏi phỏng vấn Senior Frontend/Fullstack đang hot 2025–2026 (React 19, Compiler, Next.js 15/16, INP, System Design, Micro-Frontends, AI Code Review, RUM)
updated: 2026-12-10
---

# 5. Trending (Blind, r/ExperiencedDevs, LinkedIn, Glassdoor, ITviec, TopDev — 2025–2026)

### trend-001
<!-- meta: level=senior; tags=react-19,react-compiler,memoization,performance -->
**VI:** React Compiler (ổn định cùng hệ sinh thái React 19) thay đổi cách bạn tối ưu re-render và dùng `useMemo`/`useCallback`/`React.memo` như thế nào? Khi nào compiler không thể tối ưu (bail out), và vì sao kỹ sư Senior vẫn cần hiểu sâu cơ chế tham chiếu?
**EN:** How does the React Compiler (stable in the React 19 ecosystem) change how you optimize re-renders and use `useMemo`/`useCallback`/`React.memo`? When does it bail out, and why do Senior engineers still need deep mental models of referential identity?

**Trả lời chi tiết:**
- **React Compiler làm gì dưới nắp máy**: Đây là một build-time compiler (Babel/SWC plugin) phân tích tĩnh đồ thị phụ thuộc dữ liệu (data-flow graph) trong các component và custom hook của bạn, sau đó tự động sinh ra cơ chế **fine-grained memoization** dựa trên mảng cache nội bộ (`useMemoCache`). Thay vì dev phải tự bọc `React.memo`, `useCallback`, `useMemo` khắp nơi và dễ bỏ sót dependency, compiler tự ghi nhớ từng biểu thức, JSX element và callback ở mức chi tiết hơn cả memo thủ công.
- **Thay đổi trong thực hành hằng ngày**:
  - Với phần lớn component viết chuẩn, bạn **không cần rải `useMemo`/`useCallback`/`React.memo` phòng ngừa** nữa — code sạch hơn, tránh lỗi quên dependency hoặc memo hóa sai chỗ (truyền object literal mới làm vô hiệu `React.memo`).
  - Compiler thậm chí còn memo hóa được các giá trị **sau nhánh `if` / early return** — điều mà hook `useMemo` thủ công không làm được vì vi phạm Rules of Hooks.
- **Khi nào React Compiler buộc phải "bail out" (bỏ qua tối ưu một component)**:
  1. **Vi phạm Rules of React (Immutability & Purity)**: đột biến (mutate) trực tiếp props, state hoặc giá trị đã tạo trong lúc render (ví dụ `items.sort()` ngay trong thân component thay vì `[...items].sort()`), hoặc đọc/ghi `ref.current` trong pha render.
  2. **Side-effect không an toàn hoặc escape hatch động**: dùng `eval`, `arguments`, thay đổi động thuộc tính của object trả về từ hook bên ngoài mà compiler không chứng minh được tính bất biến.
  3. **Thư viện bên thứ ba không tương thích hoàn toàn** (ví dụ một số API cũ của React Hook Form `watch()` hoặc TanStack Table trả về cùng một object reference nhưng mutate dữ liệu bên trong → compiler thấy reference không đổi nên skip cập nhật UI nếu chưa cấu hình `'use no memo'` hoặc nâng cấp bản tương thích).
- **Tại sao Senior vẫn không được "quên" tư duy re-render & kiến trúc**:
  - Compiler **chỉ tối ưu chi phí render lại của cây component**, KHÔNG sửa được thiết kế state sai (đặt state thay đổi từng mili-giây ở root context làm mọi thứ phải so sánh lại), KHÔNG thay thế được **virtualization** cho bảng 50.000 dòng, KHÔNG sửa được network waterfall hay bundle JS quá lớn.
  - Vẫn cần biết giữ `useMemo`/`useCallback` có chủ đích khi giá trị đó là **effect dependency** cực nhạy cảm (ví dụ khởi tạo WebSocket connection) để bảo vệ tính đúng đắn hành vi kể cả khi compiler thay đổi chiến lược hoặc bị tắt cục bộ.

**Detailed answer (EN):**
- **What the React Compiler does under the hood**: it is a build-time optimizing compiler that statically analyzes data flow in components and hooks and injects **fine-grained memoization** backed by an internal slot cache (`useMemoCache`). It automatically stabilizes computed values, callbacks, and JSX subtrees at a granularity finer than hand-written `React.memo` + `useMemo` + `useCallback`.
- **How day-to-day engineering changes**:
  - You stop scattering defensive `useMemo`/`useCallback`/`React.memo` across standard components—reducing boilerplate and eliminating fragile manual dependency arrays.
  - The compiler can even memoize values **after conditional early returns**, which manual `useMemo` cannot do due to the Rules of Hooks.
- **When the compiler bails out (or causes subtle bugs)**:
  1. **Violating the Rules of React (purity & immutability)**: mutating props, state, or newly rendered objects in place (e.g., `items.sort()` during render instead of `items.toSorted()`), or reading/writing `ref.current` during render.
  2. **Unanalyzable dynamic patterns**: mutating external references or dynamic patterns the compiler cannot prove safe.
  3. **Interior-mutability third-party libraries**: older patterns (such as certain versions of React Hook Form `watch()` or table instances that mutate internal properties while keeping the same object identity) can freeze UI updates under auto-memoization unless upgraded or opted out with `'use no memo'`.
- **Why Senior engineers still need deep rendering fundamentals**:
  - Auto-memoization never fixes bad state colocation, missing list virtualization for 50k rows, oversized bundles, or data-fetching waterfalls.
  - You still keep explicit memoization or stable refs when referential identity is a **correctness contract** (such as avoiding tearing down a WebSocket or external subscription in an effect).

**Follow-up:**

#### fu-1
**VI:** Nếu bạn dẫn dắt team migrate một codebase React 18 lớn (hàng trăm component legacy) sang bật React Compiler, lộ trình rollout an toàn của bạn gồm các bước nào?
**EN:** If you were leading a migration of a large legacy React 18 codebase to the React Compiler, what would your safe rollout plan look like?

**Trả lời:**
- **Bước 1 — Chạy công cụ kiểm tra sức khỏe (`react-compiler-healthcheck` & `eslint-plugin-react-hooks` bản mới)**: quét toàn repo trước để đo tỷ lệ component tuân thủ Rules of React, phát hiện sớm các lỗi mutate trong render và kiểm tra thư viện không tương thích.
- **Bước 2 — Bật ESLint rule ở chế độ `error` cho code mới**: chặn việc viết thêm vi phạm Rules of React trên PR mới trong khi xử lý dần nợ kỹ thuật cũ.
- **Bước 3 — Bật Compiler theo chế độ opt-in từng thư mục (`annotation` / `sources`)**: áp dụng trước ở 1–2 feature ít rủi ro hoặc trang có nhiều bài toán re-render, đối chiếu bằng React DevTools (huy hiệu `Memo ✨`), bộ E2E test và chỉ số RUM (INP, error rate).
- **Bước 4 — Bật mặc định toàn app & thoát hiểm cục bộ**: sau khi ổn định mới chuyển sang bật toàn cục, dùng `'use no memo'` tạm thời cho vài component legacy đặc thù (kèm ticket xử lý sau), và chỉ xóa dần `useMemo`/`useCallback` thủ công khi chắc chắn không phá effect dependency.

**Answer (EN):**
- **Step 1 — Audit with `react-compiler-healthcheck` and updated React ESLint rules**: measure how many components already follow the Rules of React and flag render-time mutations or incompatible libraries upfront.
- **Step 2 — Enforce purity in CI for new code**: turn compiler ESLint violations into errors on touched files so new PRs stop adding violations.
- **Step 3 — Incremental opt-in rollout**: enable compilation directory-by-directory or via opt-in annotations on non-critical high-rerender routes first, verifying with React DevTools (`Memo ✨` badges), E2E suites, and production RUM (INP & JS errors).
- **Step 4 — Flip to opt-out carefully**: once confident, enable globally with temporary `'use no memo'` escape hatches (tracked as tech debt) for stubborn legacy components, and only prune legacy `useMemo`/`useCallback` after verifying no effect relies on them for correctness.

#### fu-2
**VI:** Khi thấy một component đã bật React Compiler (hoặc đã bọc `React.memo`) nhưng vẫn re-render liên tục trên Profiler, bạn điều tra theo thứ tự nào?
**EN:** When a component with React Compiler (or `React.memo`) still re-renders unexpectedly in React DevTools Profiler, how do you diagnose it step by step?

**Trả lời:**
- **Kiểm tra xem compiler có thực sự tối ưu component đó không**: mở React DevTools xem component có huy hiệu `Memo ✨` không — nếu không có nghĩa là compiler đã **bail out** (kiểm tra cảnh báo ESLint hoặc output compile).
- **Bật "Record why each component rendered" trong React DevTools Profiler**: xác định chính xác nguyên nhân là do `props` đổi, `state` nội bộ đổi, `hook` đổi (như `useContext` hoặc Zustand selector trả về object mới), hay component cha đã bị unmount/remount do thay đổi `key` hoặc định nghĩa component con ngay bên trong thân component cha.
- **Soi các nguồn rò rỉ tham chiếu phổ biến**: selector Zustand kiểu `useStore(s => ({ a: s.a, b: s.b }))` luôn tạo object mới mỗi lần store đổi (cần `useShallow` hoặc chọn từng primitive); hoặc `Context.Provider` gói nhiều state không liên quan chung một `value`.
- **Kiểm tra tính ổn định của `children`**: JSX `children` tạo mới ở component cha sẽ phá `React.memo` thủ công (dù React Compiler thường xử lý được nếu toàn bộ cây cha cùng được biên dịch).

**Answer (EN):**
- **Verify compilation actually took effect**: check React DevTools for the `Memo ✨` badge; if absent, the compiler bailed out due to a purity violation or opt-out directive.
- **Enable "Record why each component rendered" in Profiler**: pinpoint whether the trigger was a prop identity change, internal state, a context/store hook update, or an accidental remount (unstable `key` or declaring a child component inside a parent's render body).
- **Audit store selectors and contexts**: a Zustand selector returning a fresh object literal `useStore(s => ({ a: s.a, b: s.b }))` triggers re-renders on every store write unless wrapped with `useShallow` or split into atomic selectors; bloated contexts re-render every consumer on unrelated field updates.
- **Inspect `children` identity**: inline JSX `children` defeats manual `React.memo` whenever the parent re-renders unless the parent is also compiled or the children element is hoisted/stabilized.

#### fu-3
**VI:** Vi phạm "Purity" trong React cụ thể là những kiểu code nào hay gặp nhất trong dự án thực tế?
**EN:** What are the most common real-world "Purity" violations in React codebases that break React Compiler or Concurrent Rendering?

**Trả lời:**
- **Đột biến mảng/object nhận từ props hoặc state ngay trong render**: `props.rows.sort(...)`, `props.items.push(...)`, `user.fullName = ...` — vừa gây bug hiển thị sai thứ tự, vừa làm compiler bail out; luôn dùng phiên bản bất biến (`toSorted`, spread `[...arr]`, `map`).
- **Đọc/ghi `ref.current` trong thân render**: dùng ref như một biến state ngầm để đếm số lần render hoặc lưu giá trị tính toán hiển thị ra JSX — khi React Concurrent hủy bỏ hoặc render lại nhiều lần (Strict Mode), giá trị ref bị lệch và UI không đồng bộ.
- **Khởi tạo giá trị không tất định trực tiếp trong render**: gọi `Math.random()`, `Date.now()` hoặc `crypto.randomUUID()` làm `key` hoặc hiển thị trực tiếp trong SSR → vừa làm hỏng tính thuần khiết vừa gây **Hydration Mismatch**.
- **Kích hoạt side-effect trong pha render**: gọi `localStorage.setItem`, bắn analytics event hay gọi `setState` của store ngoài trực tiếp trong thân component thay vì đặt trong event handler hoặc `useEffect`.

**Answer (EN):**
- **In-place mutation of props or state during render**: calling `props.rows.sort()`, `arr.push()`, or assigning properties on prop objects directly breaks referential invariants—always use immutable transforms (`toSorted()`, shallow copies).
- **Reading or writing `ref.current` during render**: treating refs as silent render-time state causes tearing under Concurrent Rendering and breaks compiler assumptions; refs belong inside event handlers and effects (except safe lazy-init guards).
- **Non-deterministic render values**: invoking `Math.random()`, `Date.now()`, or `crypto.randomUUID()` directly in JSX causes unstable keys, broken memoization, and SSR hydration mismatches.
- **Render-time side effects**: mutating external stores, writing to `localStorage`, or firing analytics directly in the render body instead of inside event handlers or effects.

---

### trend-002
<!-- meta: level=senior; tags=react-19,hooks,actions,optimistic-ui -->
**VI:** Các primitives mới trong React 19 và 19.2 (`Actions`, `useActionState`, `useOptimistic`, `use()`, `useEffectEvent`, `<Activity>`) giải quyết những bài toán thực tế nào mà trước đây viết bằng React 18 rất dễ lỗi?
**EN:** What real-world problems do React 19 and 19.2 primitives (`Actions`, `useActionState`, `useOptimistic`, `use()`, `useEffectEvent`, `<Activity>`) solve that were previously error-prone in React 18?

**Trả lời chi tiết:**
- **1. Async Transitions (Actions) & `useActionState` / `useFormStatus`**:
  - Trước đây trong React 18, mỗi form submit đều phải tự quản lý tay 3–4 state (`isLoading`, `error`, `data`), tự chặn double-submit, và rất dễ dính race condition khi user gửi liên tiếp.
  - React 19 cho phép hàm truyền vào `startTransition` hoặc `<form action={fn}>` là **async function** (*Action*). `useActionState(actionFn, initialState)` gói trọn trạng thái trả về, trạng thái `isPending`, tuần tự hóa các submit liên tiếp và hoạt động mượt với cả Server Actions (progressive enhancement ngay cả trước khi JS hydrate xong). `useFormStatus()` giúp nút Submit con tự đọc `pending` của `<form>` cha mà không cần prop drilling.
- **2. `useOptimistic` (Optimistic UI có tự động rollback)**:
  - Khi user bấm Like, gửi tin nhắn chat hoặc đổi tên item, bạn muốn UI phản hồi trong 0ms thay vì đợi API 400ms. `useOptimistic(serverState, updateFn)` hiển thị trạng thái tạm thời trong lúc async Action đang pending; ngay khi Action xong (thành công hoặc throw lỗi), React **tự động đồng bộ về `serverState` thật** (tự rollback sạch sẽ nếu thất bại mà không cần tự viết logic undo phức tạp).
  ```tsx
  function TodoList({ todos, addTodo }: Props) {
    const [optimisticTodos, addOptimistic] = useOptimistic(
      todos,
      (curr, title: string) => [...curr, { id: "temp", title, pending: true }]
    );

    async function handleAction(formData: FormData) {
      const title = String(formData.get("title") ?? "").trim();
      if (!title) return;
      addOptimistic(title);
      await addTodo(title); // Nếu lỗi hoặc hoàn tất, UI tự khớp lại `todos` thật
    }

    return (
      <form action={handleAction}>
        <input name="title" />
        <ul>{optimisticTodos.map((t) => <li key={t.id}>{t.title}</li>)}</ul>
      </form>
    );
  }
  ```
- **3. `use()` API**:
  - Khác với mọi Hook truyền thống, `use(resource)` **có thể gọi có điều kiện bên trong `if` hoặc vòng lặp**. Nó đọc được cả `Context` lẫn `Promise` — khi đọc một Promise chưa resolve, component tự động suspend lên `<Suspense>` gần nhất và bắt lỗi bằng `ErrorBoundary`. (Lưu ý: không tạo Promise mới ngay trong render của Client Component mà nhận Promise từ Server Component hoặc cache ổn định).
- **4. `useEffectEvent` & `<Activity>` (React 19.2)**:
  - **`useEffectEvent`**: giải quyết dứt điểm bài toán "kinh điển" của `useEffect` — ví dụ kết nối chat room theo `roomId` nhưng muốn đọc `theme` mới nhất để hiện toast khi kết nối xong mà **không muốn đổi `theme` làm ngắt và nối lại socket**, cũng không phải tắt ESLint `exhaustive-deps` hay lạm dụng `useRef` thủ công.
  - **`<Activity mode="visible" | "hidden">`**: ẩn một tab/panel nhưng **vẫn giữ nguyên React state & DOM state** (như vị trí cuộn, chữ đang gõ dở), đồng thời tự tạm dừng/cleanup effect khi ẩn và pre-render nội dung ẩn ở độ ưu tiên thấp — tốt hơn nhiều so với `display: none` (không dừng effect) hay conditional unmount (mất sạch state).

**Detailed answer (EN):**
- **1. Async Transitions (Actions), `useActionState`, and `useFormStatus`**:
  - In React 18, every form mutation required manual `isLoading`/`error` states, double-submit guards, and race-condition plumbing.
  - React 19 allows `startTransition` and `<form action={fn}>` to accept async functions (**Actions**). `useActionState` bundles returned state, pending status, and sequential submission handling cleanly (including progressive enhancement with Server Actions), while `useFormStatus` lets nested submit buttons read parent form pending state without prop drilling.
- **2. `useOptimistic` (declarative optimistic UI with automatic rollback)**:
  - Renders an instant optimistic overlay while an async Action is in flight. The moment the transition settles—whether it succeeds or rejects—React **automatically reconciles back to authoritative server state**, eliminating fragile hand-written rollback code.
- **3. The `use()` API**:
  - Unlike hooks, `use(Context | Promise)` can be called **conditionally inside branches and loops**. Reading an unresolved Promise integrates directly with `<Suspense>` and `ErrorBoundary` (provided the Promise is created outside Client Component render, e.g., passed from a Server Component or a cache).
- **4. `useEffectEvent` & `<Activity>` (React 19.2)**:
  - **`useEffectEvent`**: cleanly separates non-reactive logic from reactive effect dependencies—for instance, reading the latest `theme` or `toastConfig` inside a WebSocket `useEffect([roomId])` without reconnecting the socket whenever `theme` changes and without disabling `exhaustive-deps`.
  - **`<Activity mode="visible" | "hidden">`**: hides tabs/routes while **preserving component and DOM state** (scroll position, unsaved inputs), unmounting/pausing their effects while hidden, and deferring background updates at low priority—beating both unmounting (loses state) and CSS `display: none` (keeps effects running).

**Follow-up:**

#### fu-1
**VI:** Nếu bạn truyền một Promise được tạo trực tiếp bằng `fetch(...)` ngay trong thân Client Component vào `use(promise)`, chuyện gì sẽ xảy ra?
**EN:** What goes wrong if you create a `fetch(...)` Promise directly inside a Client Component's render body and pass it to `use()`?

**Trả lời:**
- **Vòng lặp suspend vô hạn (Infinite Suspend Loop)**: mỗi lần Promise chưa resolve khiến component suspend, rồi React thử render lại, một đối tượng `Promise` **hoàn toàn mới** lại được tạo ra → React không nhận ra đó là cùng một tác vụ bất đồng bộ nên lại suspend mãi mãi và spam API liên tục.
- **Cách dùng đúng #1 — Tạo Promise ở Server Component rồi truyền xuống Client Component**: Server Component khởi chạy query (không `await` nếu muốn stream sớm) rồi truyền Promise qua props xuống Client Component bọc trong `<Suspense>` → dữ liệu vừa được stream song song vừa ổn định tham chiếu.
- **Cách dùng đúng #2 — Dùng tầng cache/library có hỗ trợ Suspense**: dùng TanStack Query (`useSuspenseQuery`), Relay, hoặc một cache keyed theo tham số ở ngoài render cycle để cùng một key luôn trả về đúng cùng một Promise instance.
- **Xử lý lỗi đi kèm**: luôn bọc thêm `ErrorBoundary` quanh `<Suspense>` (hoặc xử lý `.catch` phù hợp) vì Promise reject bên trong `use()` sẽ throw lỗi lên ErrorBoundary gần nhất thay vì chỉ log console.

**Answer (EN):**
- **Infinite suspend loop**: when a component suspends and React retries rendering, calling `fetch()` inside render creates a brand-new `Promise` instance on every attempt, causing React to suspend endlessly and flood your backend.
- **Correct pattern #1 — Stream Promises from Server Components**: start the async query in a Server Component and pass the Promise prop down to a `<Suspense>`-wrapped Client Component so reference identity stays stable and data streams in parallel.
- **Correct pattern #2 — Suspense-aware caches**: use TanStack Query (`useSuspenseQuery`) or a module-level keyed cache that returns the exact same Promise instance for identical inputs.
- **Pair with `ErrorBoundary`**: rejected Promises passed to `use()` propagate to the nearest `ErrorBoundary`, so always pair `<Suspense>` with graceful error recovery.

#### fu-2
**VI:** Những lỗi phổ biến nào dễ mắc phải khi dùng `useEffectEvent` sai cách?
**EN:** What common anti-patterns or pitfalls should you avoid when using `useEffectEvent`?

**Trả lời:**
- **Lạm dụng để "giấu" dependency thực sự cần phản ứng**: nếu `roomId` đổi thì socket **phải** kết nối lại sang phòng mới — bọc `roomId` vào `useEffectEvent` chỉ để làm đẹp mảng dependency là bug logic nghiêm trọng. Chỉ dùng `useEffectEvent` cho dữ liệu **phụ trợ cần giá trị mới nhất tại thời điểm sự kiện nổ ra** (analytics metadata, theme toast, callback log).
- **Truyền hàm `useEffectEvent` xuống component con qua props hoặc đưa vào mảng dependency**: `useEffectEvent` chỉ được phép gọi **trực tiếp bên trong các `useEffect` / `useLayoutEffect` của chính component đó**, không dùng làm event handler truyền đi nơi khác.
- **Gọi trong pha render**: giống event handler thông thường, không được gọi trong lúc render.
- **Quên rằng nó KHÔNG thay thế việc sửa kiến trúc effect thừa**: nếu một logic có thể xử lý ngay trong `onClick` / `onSubmit` (event handler thật sự) hoặc tính trực tiếp trong render thì bỏ luôn `useEffect` thay vì thêm `useEffectEvent`.

**Answer (EN):**
- **Hiding genuinely reactive dependencies**: if changing `roomId` *should* reconnect the socket, moving it into `useEffectEvent` breaks synchronization. Reserve `useEffectEvent` strictly for non-reactive reads needed at event-firing time (current `theme`, logging metadata, latest callback).
- **Passing Effect Events as props or listing them in dependency arrays**: Effect Events are local to the declaring component and must only be invoked inside its own effects, never passed to children or added to dependency arrays.
- **Calling during render**: they must never execute in the render phase.
- **Forgetting "You Might Not Need an Effect"**: if logic belongs directly in a user event handler (`onClick`/`onSubmit`) or derived state, remove the `useEffect` entirely instead of patching it with `useEffectEvent`.

#### fu-3
**VI:** Với `useOptimistic`, nếu người dùng bấm "Like" 3 lần liên tiếp trong lúc mạng lag, bạn xử lý xung đột trạng thái và phản hồi lỗi ra sao?
**EN:** With `useOptimistic`, if a user clicks "Like" three times rapidly on a flaky network, how do you handle state conflicts and error feedback?

**Trả lời:**
- **Reducer phải thuần và dựa trên hành động/intent rõ ràng**: dùng hàm reducer theo trạng thái đích (`desiredLiked: boolean`) thay vì chỉ cộng trừ mù (`count + 1`) để tránh đếm sai thành +3 cho cùng một user.
- **Tuần tự hóa hoặc hủy request cũ cho cùng entity**: dùng `useActionState` (tự xếp hàng tuần tự) hoặc hủy request cũ bằng `AbortController` / gửi kèm `clientTimestamp` hoặc version lên backend (backend áp dụng idempotent `PUT /posts/:id/like` với `{ liked: true/false }` thay vì `POST /toggle` không idempotent!).
- **Phản hồi rõ ràng khi rollback xảy ra**: `useOptimistic` tự hoàn trả giao diện về trạng thái cũ khi action lỗi — nếu không hiện toast thông báo *"Không thể lưu thay đổi, vui lòng thử lại"*, người dùng sẽ thấy nút tim tự tắt một cách khó hiểu (silent revert).
- **Phân biệt hành động nên Optimistic vs không nên**: chỉ dùng optimistic UI cho thao tác xác suất thành công ~99% và ít hậu quả (like, bookmark, kéo thả thứ tự, gửi tin nhắn chat); **tuyệt đối không** giả vờ thành công cho thanh toán, chuyển tiền hay trừ tồn kho cuối cùng.

**Answer (EN):**
- **Write idempotent reducers and endpoints**: model the optimistic update around desired state (`liked: true/false`) and make the backend endpoint idempotent (`PUT /like`) rather than a non-idempotent `toggle` that drifts under rapid clicks.
- **Serialize or supersede in-flight mutations**: queue rapid actions per entity (via `useActionState` or per-entity queues) or discard stale responses so an older network reply never overwrites a newer user intent.
- **Surface rollback feedback**: because `useOptimistic` automatically reverts UI state on failure, always pair rejection with a subtle error toast/retry cue so users aren't baffled by a silent revert.
- **Choose appropriate actions**: reserve optimistic updates for high-success, low-risk interactions (likes, reordering, chat messages)—never fake success for payments, transfers, or scarce inventory reservations.

---

### trend-003
<!-- meta: level=senior; tags=nextjs,caching,ppr,app-router -->
**VI:** 4 tầng caching trong Next.js App Router hoạt động thế nào, mặc định caching đã thay đổi ra sao từ Next.js 15/16 (explicit caching & `"use cache"`), và Partial Prerendering (PPR) giải quyết đánh đổi Static vs Dynamic ra sao?
**EN:** How do the 4 caching layers in Next.js App Router work, how did defaults shift in Next.js 15/16 (explicit caching & `"use cache"`), and how does Partial Prerendering (PPR) resolve the static vs. dynamic trade-off?

**Trả lời chi tiết:**
- **4 tầng Cache kinh điển trong Next.js App Router**:
  1. **Request Memoization** *(Server, vòng đời 1 HTTP request)*: tự động gộp nhiều lời gọi `fetch` giống hệt nhau (hoặc hàm bọc `React.cache()`) trong cùng một cây render để tránh gọi trùng DB/API ở layout và page.
  2. **Data Cache** *(Server, bền vững xuyên nhiều request & deploy)*: lưu kết quả dữ liệu (từ `fetch` có opt-in cache hoặc hàm dùng `"use cache"`), hỗ trợ revalidate theo thời gian (`cacheLife`) hoặc theo tag (`cacheTag`).
  3. **Full Route Cache** *(Server)*: lưu trước kết quả render HTML + RSC payload cho các route/shell tĩnh lúc build hoặc sau ISR.
  4. **Router Cache** *(Client, in-memory trình duyệt)*: cache RSC payload của các route vừa ghé hoặc đã prefetch để bấm Back/Forward và chuyển trang tức thời.
- **Bước ngoặt lớn ở Next.js 15 & 16 (nói nhầm default Next.js 14 là điểm trừ lớn trong phỏng vấn 2026!)**:
  - **Next.js 14 cũ**: `fetch` và `GET` Route Handler bị **cache mặc định** → cực kỳ nhiều bug dữ liệu cũ (stale data) khó lường.
  - **Next.js 15**: đảo ngược mặc định — `fetch`, `GET` Route Handler và Client Router Cache cho Page chuyển sang **không cache mặc định** (`no-store`), ép dev phải chọn cache một cách tường minh.
  - **Next.js 16 (`cacheComponents` & `"use cache"`)**: hợp nhất mô hình caching bằng chỉ thị tường minh **`"use cache"`** ở cấp file, component hoặc hàm dữ liệu — kết hợp với `cacheLife("hours")` và `cacheTag("product-123")` — áp dụng được cho **mọi nguồn dữ liệu** (ORM/Prisma/Drizzle/SQL trực tiếp, không còn bị bó buộc vào `fetch` nữa!).
- **Partial Prerendering (PPR) — Xóa bỏ thế lưỡng nan "Static hay Dynamic"**:
  - Trước đây chỉ cần 1 component nhỏ ở góc phải đọc `cookies()` để hiện avatar/giỏ hàng là **cả trang e-commerce mất luôn lợi thế tĩnh**, phải render dynamic từ đầu mỗi request.
  - Với PPR, Next.js **prerender sẵn Static Shell** (navbar, layout, thông tin sản phẩm được cache) để CDN trả về gần như tức thời (TTFB < 50ms), đồng thời để các "lỗ động" (giá cá nhân hóa, tồn kho realtime, giỏ hàng) bọc trong `<Suspense>` **stream song song** trong cùng một HTTP response ngay khi server tính xong.
  ```tsx
  // Component tĩnh / được cache tường minh theo entity tag
  async function ProductSummary({ id }: { id: string }) {
    "use cache";
    cacheTag(`product-${id}`);
    cacheLife("hours");
    const product = await db.products.findUnique({ where: { id } });
    return <SummaryView product={product} />;
  }

  // Trang kết hợp Shell tĩnh + lỗ Dynamic stream qua Suspense
  export default function ProductPage({ params }: Props) {
    return (
      <main>
        <ProductSummary id={params.id} />
        <Suspense fallback={<CartBadgeSkeleton />}>
          <DynamicInventoryAndCart productId={params.id} />
        </Suspense>
      </main>
    );
  }
  ```

**Detailed answer (EN):**
- **The 4 caching layers in Next.js App Router**:
  1. **Request Memoization** *(server, single-request scope)*: deduplicates identical `fetch` calls (or `React.cache()` functions) across layout and page components within one render pass.
  2. **Data Cache** *(server, persistent across requests)*: stores cached data responses or `"use cache"` function results, invalidated by time (`cacheLife`) or entity tags (`cacheTag`).
  3. **Full Route Cache** *(server)*: stores prerendered HTML and RSC payloads for static routes/shells.
  4. **Router Cache** *(client, in-memory)*: caches prefetched and visited RSC segments in the browser for instant client-side navigation.
- **The Next.js 15 & 16 shift to explicit caching (citing Next 14 defaults is a 2026 red flag)**:
  - Next.js 15 switched `fetch`, `GET` Route Handlers, and page Router Cache entries to **uncached by default**, eliminating surprise stale-data bugs.
  - Next.js 16 unified caching around **`cacheComponents`** and the explicit **`"use cache"`** directive paired with `cacheLife` and `cacheTag`, enabling granular caching on components or direct DB/ORM queries (Prisma/Drizzle)—not just `fetch`.
- **Partial Prerendering (PPR)**:
  - Previously, reading `cookies()` in a tiny cart badge forced an entire e-commerce page to opt out of static caching.
  - PPR prerenders a **static HTML shell** (served immediately from the edge for ultra-low TTFB) while leaving personalized/live regions inside `<Suspense>` boundaries that **stream dynamically in parallel** within the same HTTP response.

**Follow-up:**

#### fu-1
**VI:** So sánh chiến lược hủy cache (cache invalidation) bằng `updateTag`, `revalidateTag` và `revalidatePath` trong Next.js. Khi nào dùng cái nào?
**EN:** Compare cache invalidation with `updateTag`, `revalidateTag`, and `revalidatePath` in Next.js. When should you use each?

**Trả lời:**
- **Đặt tag theo Domain Entity thay vì theo UI route**: gắn tag như `product-42`, `org-7-members` thay vì `homepage` để khi dữ liệu thay đổi, mọi trang đang dùng entity đó (trang danh sách, trang chi tiết, widget gợi ý) đều được cập nhật nhất quán.
- **`updateTag` (Read-your-own-writes tức thời trong Server Action)**: hết hạn cache ngay lập tức để chính người dùng vừa bấm "Lưu" nhìn thấy dữ liệu mới ngay trong lần render kế tiếp mà không bị thấy bản cũ thoáng qua.
- **`revalidateTag(tag, profile)` (Stale-While-Revalidate)**: phục vụ bản cache cũ ngay cho traffic hiện tại trong lúc âm thầm tái tạo dữ liệu mới ở nền — tối ưu cho trang có lưu lượng cực lớn (danh mục sản phẩm, bài viết tin tức) nơi chấp nhận độ trễ cập nhật vài giây để tránh thundering herd vào DB.
- **`revalidatePath(path)`**: chỉ dùng khi phạm vi hủy gắn chặt với một đường dẫn cụ thể đơn lẻ; tránh lạm dụng `revalidatePath("/", "layout")` vì nó thổi bay toàn bộ cache của cả ứng dụng gây sốc tải database.

**Answer (EN):**
- **Tag by domain entity, not UI location**: tag caches with `product-42` or `org-7-members` so mutating one entity invalidates every page, sidebar, and widget displaying it.
- **`updateTag` (immediate read-your-own-writes)**: use inside Server Actions when the acting user must immediately see their own write without a stale flash.
- **`revalidateTag` (stale-while-revalidate semantics)**: ideal for high-traffic shared views (catalogs, blogs) where serving a momentarily stale copy while refreshing in the background protects the database from stampedes.
- **`revalidatePath`**: reserve for single-route invalidation; avoid broad `revalidatePath("/", "layout")` calls that wipe the entire app's cache and trigger DB spikes.

#### fu-2
**VI:** Làm sao đảm bảo KHÔNG BAO GIỜ rò rỉ dữ liệu cá nhân (session/cookie/quyền hạn) của User A sang User B khi dùng `"use cache"` hoặc Full Route Cache?
**EN:** How do you guarantee that User A's personalized data (session, cookies, permissions) never leaks to User B when using `"use cache"` or Full Route Cache?

**Trả lời:**
- **Không đọc `cookies()`, `headers()` hay `searchParams` trực tiếp bên trong phạm vi `"use cache"`**: Next.js 16 chủ động báo lỗi build/runtime nếu bạn gọi request API bên trong `"use cache"` chia sẻ; hãy đọc session ở ngoài ranh giới cache.
- **Tách rạch ròi phần công khai dùng chung vs phần cá nhân hóa**: đặt toàn bộ dữ liệu phụ thuộc user (giỏ hàng, quyền admin, thông báo) vào các component dynamic bọc trong `<Suspense>` (không cache chung), chỉ cache phần công khai hoặc dùng chung theo tier (`plan: "pro"`).
- **Cẩn trọng với Cardinality & Cache Key khi truyền tham số vào hàm cache**: mọi đối số truyền vào hàm `"use cache"` đều trở thành một phần của cache key — nếu bạn truyền `userId` của 1 triệu user vào shared cache, vừa tốn RAM/storage vô ích vừa dễ gây cache eviction cho các key công khai quan trọng.
- **Khi thực sự cần cache riêng theo user**: dùng `"use cache: private"` (cho phép đọc cookie nhưng tuyệt đối không chia sẻ lên CDN/shared cache giữa các user) hoặc cache ở tầng Redis/Client (TanStack Query) có key tách biệt theo `userId` + `tenantId`.

**Answer (EN):**
- **Never read `cookies()` or `headers()` inside shared `"use cache"` scopes**: read auth context outside the cache boundary so request-scoped identity can never pollute a shared cache entry.
- **Isolate public vs. user-specific UI**: cache only shared/public or coarse-grained segments (e.g., by `locale` or `planTier`), and wrap user-specific UI (cart, notifications, permissions) in uncached `<Suspense>` boundaries.
- **Watch cache-key cardinality**: arguments to `"use cache"` form the cache key—passing unbounded per-user IDs into shared caches bloats cache memory and evicts hot shared entries.
- **For per-user caching**: use `"use cache: private"` (never stored in shared CDN caches) or a tenant-scoped Redis/client cache keyed explicitly by `(tenantId, userId)`.

#### fu-3
**VI:** Khi triển khai Next.js self-hosted trên nhiều container Docker/Kubernetes (không dùng Vercel), hệ thống Data Cache và ISR mặc định gặp vấn đề gì và xử lý ra sao?
**EN:** When self-hosting Next.js across multiple Docker/Kubernetes replicas (outside Vercel), what breaks with the default Data Cache / ISR setup and how do you fix it?

**Trả lời:**
- **Vấn đề mặc định — Cache lưu trên đĩa cục bộ từng Pod**: mặc định Next.js ghi Data Cache và Full Route Cache xuống filesystem local (`.next/cache`). Khi chạy 5 Pod sau Load Balancer, Pod 1 nhận lệnh `revalidateTag("product-1")` và cập nhật dữ liệu mới, nhưng Pod 2–5 **vẫn giữ bản cache cũ** → người dùng F5 thấy dữ liệu lúc cũ lúc mới loạn xạ!
- **Giải pháp chuẩn Production — Custom `cacheHandler` dùng Redis chung**: cấu hình `cacheHandler` trong `next.config.ts` (ví dụ dùng `@neshca/cache-handler` hoặc handler Redis tự viết) để mọi Pod cùng đọc/ghi Data Cache và tag invalidation trên một cụm Redis tập trung.
- **Đồng bộ In-Memory L1 + Redis L2 qua Pub/Sub**: kết hợp cache L1 siêu nhanh trong RAM từng Pod với Redis Pub/Sub phát tín hiệu invalidate ngay lập tức sang tất cả Pod khác khi một tag bị xóa.
- **Image Optimization & Static Assets**: đặt CDN (Cloudflare/CloudFront) phía trước cho `/_next/static/*` và dùng dịch vụ ảnh chuyên dụng hoặc shared cache cho `/_next/image` để tránh từng Pod tự nén lại cùng một ảnh gây nghẽn CPU.

**Answer (EN):**
- **The local-filesystem pitfall**: by default, Next.js writes Data and Full Route caches to local `.next/cache` on disk. Across 5 Kubernetes pods, invalidating a tag on Pod 1 leaves Pods 2–5 serving stale data, causing inconsistent reloads.
- **Centralized `cacheHandler` backed by Redis**: configure a custom `cacheHandler` in `next.config.ts` so all replicas share a single Redis-backed cache and tag-invalidation store.
- **L1 in-memory + Redis Pub/Sub invalidation**: pair fast per-pod LRU caches with Redis Pub/Sub broadcast messages so tag evictions propagate to every replica within milliseconds.
- **CDN & asset offloading**: front `/_next/static/*` with a CDN and centralize or offload `/_next/image` optimization so pods don't duplicate CPU-heavy image transforms.

---

### trend-004
<!-- meta: level=senior; tags=nextjs,server-actions,security,hydration -->
**VI:** Tại sao trong phỏng vấn Senior Next.js thường hỏi sâu về bảo mật **Server Actions** và cách chẩn đoán triệt để lỗi **Hydration Mismatch** trên production?
**EN:** Why do Senior Next.js interviews heavily probe **Server Actions security** and systematic **Hydration Mismatch** debugging in production?

**Trả lời chi tiết:**
- **1. Bảo mật Server Actions — Sai lầm chết người khi tưởng nó là "hàm nội bộ"**:
  - Dưới góc nhìn mạng, **mọi hàm gắn `"use server"` đều tự động phơi bày thành một public HTTP `POST` endpoint** với một Action ID. Bất kỳ ai mở DevTools Network cũng có thể copy `curl` và bắn trực tiếp request kèm payload giả mạo tới Server Action đó — bất kể bạn có ẩn nút bấm trên giao diện hay không!
  - **5 nguyên tắc bảo mật bắt buộc cho mỗi Server Action**:
    1. **Xác thực (Authentication) & Phân quyền (Authorization) lại ngay đầu hàm**: KHÔNG dựa vào Next.js Middleware làm lớp phòng thủ duy nhất (defense-in-depth, đặc biệt sau bài học các lỗ hổng bypass middleware) và không tin vào việc trang cha đã kiểm tra role. Kiểm tra rõ `session.user` có quyền sở hữu tài nguyên (`order.userId === session.user.id` — chống BOLA/IDOR).
    2. **Validate mọi input bằng Zod/Valibot**: TypeScript type biến mất hoàn toàn ở runtime; luôn parse tham số trước khi chạm DB.
    3. **Kiểm soát giá trị trả về & Closure**: không trả nguyên bản ghi DB chứa trường nhạy cảm về client; cẩn trọng với **biến closure được capture** trong inline Server Action (Next.js mã hóa closure gửi qua mạng, nhưng lạm dụng dễ phình payload hoặc lộ cấu trúc ngoài ý muốn — ưu tiên truyền ID tối giản rồi tự truy vấn lại từ DB).
    4. **Không truyền trực tiếp lỗi thô ra client**: catch lỗi DB/nội bộ, log server-side và chỉ trả mã lỗi thân thiện để tránh lộ schema/stack trace.
    5. **Rate limiting & kiểm tra `Origin`**: Next.js kiểm tra `Origin` vs `Host` chống CSRF cơ bản, nhưng cần cấu hình đúng `serverActions.allowedOrigins` khi chạy sau reverse proxy và gắn rate limit cho các action tốn tài nguyên/nhạy cảm.
- **2. Chẩn đoán & xử lý Hydration Mismatch triệt để**:
  - **Bản chất**: SSR sinh ra cây HTML từ Server; khi JS tải xong trên trình duyệt, React chạy render lần đầu ở Client và đối chiếu khớp với DOM sẵn có. Nếu output giữa Server và Client khác nhau, React báo Hydration Mismatch — nhẹ thì nháy giao diện/mất state input, nặng thì React phải **hủy toàn bộ cây SSR và render lại từ đầu phía Client**, phá hỏng hoàn toàn LCP và INP.
  - **5 nguyên nhân thực tế hay gặp nhất**:
    1. Phụ thuộc môi trường trình duyệt ngay trong render (`window.innerWidth`, `localStorage`, `navigator.language`, dark mode đọc trực tiếp từ `localStorage`).
    2. Thời gian/múi giờ & locale khác nhau giữa server UTC và trình duyệt user UTC+7 (`new Date().toLocaleString()`).
    3. Giá trị ngẫu nhiên (`Math.random()`, `Date.now()`) trong render.
    4. HTML lồng thẻ sai chuẩn (ví dụ `<p>` bọc `<div>`, `<a>` bọc `<a>`, `<table>` thiếu `<tbody>`) khiến trình duyệt tự sửa cây DOM trước khi React kịp hydrate.
    5. Browser extension của người dùng (Grammarly, dịch trang, ad-blocker) tiêm thuộc tính/node lạ vào `<html>`/`<body>` hoặc input.
  - **Cách sửa chuẩn Senior (không vứt `suppressHydrationWarning` bừa bãi)**:
    - Dùng `useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)` cho dữ liệu chỉ có trên client (như media query / online status) với fallback đồng nhất ở server.
    - Truyền `locale`/`timezone` tường minh (từ cookie/header) hoặc render ngày giờ động sau mount; với dark mode, tiêm một tiny inline script đồng bộ trước paint đọc cookie/class trên `<html>` (chỉ đặt `suppressHydrationWarning` duy nhất trên `<html>` cho class theme).

**Detailed answer (EN):**
- **1. Server Actions security — treating them as public HTTP POST endpoints**:
  - Every `"use server"` function is compiled into a **publicly reachable HTTP `POST` endpoint**. Hiding a button in the UI provides zero security—anyone can replay or forge the request via `curl`.
  - **Five mandatory safeguards**:
    1. **Re-verify AuthN and AuthZ inside every action**: never rely solely on middleware or page-level guards; validate session and object ownership (`record.userId === session.user.id`) right at the top of the action.
    2. **Runtime schema validation (Zod)**: TypeScript types vanish at runtime—validate and sanitize every argument before touching the database.
    3. **Minimize return values and closures**: return only safe DTOs (never raw DB rows), and avoid capturing large or sensitive objects inside inline action closures—pass minimal IDs and re-fetch server-side.
    4. **Safe error handling**: log internal DB errors on the server and return structured, user-safe error objects.
    5. **Rate limiting & proxy `allowedOrigins`**: enforce rate limits on sensitive actions and configure `allowedOrigins` accurately behind reverse proxies.
- **2. Systematic Hydration Mismatch debugging**:
  - **Impact**: when client initial render diverges from SSR HTML, React logs mismatches or bails out of SSR entirely and re-renders client-side—wrecking LCP and INP.
  - **Top 5 root causes**: browser-only APIs (`window`, `localStorage`) read during render; server-UTC vs. client-local `Date`/locale formatting; `Math.random()` in render; invalid HTML nesting (`<div>` inside `<p>`) auto-repaired by the browser parser; and third-party browser extensions mutating DOM nodes.
  - **Proper fixes (never slap `suppressHydrationWarning` everywhere)**: use `useSyncExternalStore` with an explicit `getServerSnapshot`, standardize locale/timezone formatting, fix invalid HTML nesting, and restrict `suppressHydrationWarning` strictly to known intentional cases (like theme classes on `<html>` or formatted timestamps).

**Follow-up:**

#### fu-1
**VI:** Khi nào nên dùng Next.js Server Actions và khi nào nên dùng Route Handlers (`app/api/.../route.ts`)?
**EN:** When should you choose Next.js Server Actions over Route Handlers (`app/api/.../route.ts`), and vice versa?

**Trả lời:**
- **Ưu tiên Server Actions cho**: các thao tác **ghi/mutation nội bộ xuất phát từ UI React** (tạo/sửa/xóa bản ghi, submit form) nơi bạn muốn tích hợp chặt với `useActionState`, `useOptimistic`, progressive enhancement và tự động `updateTag`/`revalidateTag` kèm trả về RSC tree mới trong **cùng 1 round-trip HTTP**.
- **Ưu tiên Route Handlers cho**:
  1. **API công khai / Webhook / Mobile app / bên thứ 3 gọi vào** (cần URL REST ổn định, status code HTTP chuẩn, CORS, kiểm tra chữ ký webhook).
  2. **Tác vụ đọc dữ liệu cần HTTP caching (`GET` + `Cache-Control` / CDN)** — Server Actions luôn dùng `POST` nên không thể cache qua HTTP GET ở CDN.
  3. **Streaming phản hồi (SSE cho LLM, tải file nhị phân lớn, `multipart/form-data` tùy biến)** và chạy nhiều request song song (Server Actions trong Next.js được thiết kế chạy tuần tự cho mutations trên cùng client để tránh xung đột state).
- **Tránh dùng Server Action để fetch dữ liệu**: gọi Server Action trong `useEffect` để lấy danh sách dữ liệu là anti-pattern (mất HTTP cache, bị tuần tự hóa, sai ngữ nghĩa `POST`).

**Answer (EN):**
- **Choose Server Actions for**: **first-party UI mutations** (forms, CRUD actions) tightly coupled with `useActionState`, `useOptimistic`, and single-round-trip `updateTag`/`revalidateTag` UI refreshes.
- **Choose Route Handlers for**:
  1. **External consumers, webhooks, and mobile clients** needing stable REST URLs, explicit HTTP status codes, and signature verification.
  2. **Cacheable `GET` reads** leveraging CDN/browser `Cache-Control` headers (Server Actions are always `POST`).
  3. **Custom streaming responses (LLM SSE, binary downloads)** or concurrent non-mutating requests (Server Actions serialize mutations sequentially per client).
- **Never use Server Actions for data fetching**: calling a `POST` Server Action inside `useEffect` to load read data forfeits caching and creates unnecessary bottlenecks.

#### fu-2
**VI:** Làm sao sử dụng `Data Access Layer (DAL)` trong Next.js App Router để tập trung phân quyền và tránh lộ trường nhạy cảm sang Client Component?
**EN:** How do you structure a Data Access Layer (DAL) in Next.js App Router to centralize authorization and prevent leaking sensitive fields to Client Components?

**Trả lời:**
- **Tập trung mọi truy cập DB & kiểm tra quyền vào một tầng `src/data/` duy nhất**: thay vì gọi `prisma.user.findUnique` rải rác trong Page, Layout và Server Action, mọi truy vấn đều đi qua các hàm DAL như `getOrderForCurrentUser(orderId)` (có bọc `React.cache` để gộp nhiều lệnh gọi trong cùng 1 request).
- **Đánh dấu ranh giới server cứng bằng `import "server-only"`**: đặt `import "server-only"` ở đầu các file DAL để bundler báo lỗi build ngay lập tức nếu có ai vô tình import module truy cập DB hoặc bí mật vào Client Component.
- **Ánh xạ sang DTO tối thiểu (Explicit Projection)**: hàm DAL chỉ `select` và trả về đúng các trường UI cần (`{ id, name, role }`), tuyệt đối không trả nguyên object `User` chứa `passwordHash`, `stripeCustomerId` hay `internalFlags` — kết hợp React `experimental_taintObjectReference` / `taintUniqueValue` làm lớp bảo hiểm phụ.
- **Dễ kiểm toán bảo mật**: khi toàn bộ auth check và truy vấn nằm ở DAL, việc review bảo mật hoặc thay đổi mô hình RBAC chỉ cần kiểm tra tập trung ở một nơi thay vì dò hàng trăm component.

**Answer (EN):**
- **Centralize DB reads and auth checks in `src/data/`**: route every Server Component and Server Action through dedicated DAL helpers (e.g., `getOrderForCurrentUser`, memoized per request with `React.cache`) instead of scattering raw ORM queries across UI files.
- **Enforce hard server boundaries with `import "server-only"`**: guarantees a build-time error if any Client Component accidentally imports database clients or secret-handling modules.
- **Return minimal explicit DTOs**: explicitly project only UI-safe fields (`id`, `displayName`, `role`) so secrets like `passwordHash` or internal billing IDs can never cross the RSC serialization boundary.
- **Auditability**: centralizing authorization inside the DAL makes security reviews and RBAC refactors tractable across large codebases.

#### fu-3
**VI:** Tại sao một số lỗi Hydration chỉ xuất hiện trên Production của người dùng thật mà không hề tái hiện được ở môi trường Local Dev?
**EN:** Why do certain Hydration Mismatches only happen for real users in production and never reproduce locally?

**Trả lời:**
- **Khác biệt Múi giờ & Ngôn ngữ trình duyệt**: máy dev thường chạy trùng múi giờ với server local, nhưng trên production server chạy `UTC` còn trình duyệt người dùng ở `Asia/Ho_Chi_Minh` (`UTC+7`) hoặc cài locale `vi-VN` / `en-GB` → `toLocaleDateString()` cho kết quả lệch hẳn (đặc biệt quanh nửa đêm có thể lệch cả ngày!).
- **Browser Extensions & Trình duyệt di động**: phần mở rộng như Google Translate (bọc text trong thẻ `<font>`), Grammarly, Dark Reader hay trình duyệt in-app của Zalo/Facebook sửa đổi DOM ngay trước khi React hydrate.
- **Dữ liệu thật chứa ký tự hoặc trạng thái bất ngờ**: một bản ghi DB có chứa HTML chưa sanitize hoặc giá trị `null` làm rẽ nhánh render khác nhau giữa server và client (hoặc CDN/Edge cache phục vụ HTML cũ khớp nhầm với bundle JS mới sau deploy — lỗi Version Skew).
- **Cách bắt lỗi trên production**: gắn callback `onRecoverableError` trong `hydrateRoot` đẩy lên Sentry kèm URL, user-agent, release version và component stack để nhóm lỗi theo nguyên nhân gốc thay vì mò mẫm.

**Answer (EN):**
- **Timezone & locale divergence**: local dev shares the host timezone, whereas production servers run in `UTC` while real users run in `UTC+7` or diverse browser locales—breaking `toLocaleDateString()` and midnight date boundaries.
- **Browser extensions & in-app webviews**: Google Translate, Grammarly, password managers, or mobile in-app browsers mutate the DOM right before React hydrates.
- **Real data edge cases & version skew**: edge-case DB values or a CDN serving stale SSR HTML alongside a newly deployed JS bundle trigger structural mismatches.
- **Production visibility**: hook `onRecoverableError` in `hydrateRoot` to ship component stacks, release SHA, and browser metadata to Sentry/RUM so real-world hydration regressions are immediately actionable.

---

### trend-005
<!-- meta: level=senior; tags=performance,inp,core-web-vitals,browser -->
**VI:** Interaction to Next Paint (INP) đã thay thế FID trong Core Web Vitals. Giải thích 3 pha của INP, cách đo chính xác (Lab vs Field), và các kỹ thuật tối ưu INP hiệu quả nhất cho ứng dụng React/Next.js nặng?
**EN:** Interaction to Next Paint (INP) replaced FID in Core Web Vitals. Explain the 3 phases of INP, Lab vs. Field measurement, and the highest-impact optimizations for heavy React/Next.js apps.

**Trả lời chi tiết:**
- **Tại sao FID bị thay thế bởi INP**:
  - **FID (First Input Delay)** chỉ đo độ trễ phản hồi của **tương tác đầu tiên** và chỉ đo phần chờ main thread rảnh (bỏ qua hoàn toàn thời gian chạy event handler lẫn thời gian vẽ lại màn hình).
  - **INP (Interaction to Next Paint)** theo dõi **toàn bộ các tương tác** (click, tap, nhấn phím) trong suốt vòng đời trang và lấy giá trị tệ nhất (xấp xỉ p98 với trang nhiều tương tác), đo trọn vẹn từ lúc người dùng bấm cho tới khi **frame hình ảnh kế tiếp thực sự được vẽ (paint)** lên màn hình. Ngưỡng chuẩn ở phân vị thứ 75 (p75): **Good ≤ 200ms**, Needs Improvement 200–500ms, Poor > 500ms.
- **3 pha cấu thành INP (phải phân tích tách bạch để chữa đúng bệnh!)**:
  ```text
  User Click ──► [1. Input Delay] ──► [2. Processing Duration] ──► [3. Presentation Delay] ──► Next Paint
                   (Main thread         (JS event handlers &          (Style recalc, Layout,
                    đang bận task        React state update/           Paint, Composite)
                    khác/hydration)      reconciliation)
  ```
  1. **Input Delay**: trình duyệt nhận cú click nhưng chưa chạy handler được vì main thread đang kẹt bởi một **Long Task** (> 50ms) khác (hydration, script quảng cáo/analytics, hoặc timer chạy nền).
  2. **Processing Duration**: thời gian chạy JS của các event handler (`onClick`, `onInput`) và quá trình React reconcile/commit.
  3. **Presentation Delay**: thời gian trình duyệt tính lại Style, Layout (reflow), Paint và Composite để đẩy frame mới ra màn hình — bùng nổ mạnh khi DOM quá lớn (> 1.500–3.000 node) hoặc dính **Forced Synchronous Layout** (đọc `offsetHeight` ngay sau khi sửa style).
- **Đo đúng chuẩn (Field vs Lab)**:
  - **Field / RUM (nguồn sự thật)**: dùng CrUX + thư viện `web-vitals` (`onINP` có `attribution` build để biết chính xác **phần tử nào bị click**, pha nào chiếm nhiều ms nhất và script nào gây Long Animation Frame — **LoAF API**), tách riêng p75 Mobile và Desktop (mobile Android tầm trung chậm hơn MacBook M-series 4–6×!).
  - **Lab**: dùng Chrome DevTools Performance panel với **CPU 4x–6x slowdown** (Lighthouse truyền thống đo TBT chỉ là chỉ số gián tiếp cho lúc tải trang, không mô phỏng hết tương tác phức tạp sau tải).
- **Bộ kỹ thuật chữa INP hiệu quả nhất trong React/Next.js**:
  - **Giảm Input Delay**: giảm JS tải & hydrate ban đầu bằng React Server Components + code splitting; trì hoãn/cô lập third-party scripts (GTM, chat widget) ra khỏi critical path.
  - **Giảm Processing Duration**: tách phản hồi tức thời khỏi việc nặng bằng `useTransition` / `useDeferredValue` (ô input phản hồi ngay trong 1 frame, danh sách lọc chạy nền có thể bị ngắt); với tác vụ JS nặng không phải React, chia nhỏ và nhường main thread bằng `await scheduler.yield()` (fallback `setTimeout(0)`) hoặc đẩy sang **Web Worker**.
  - **Giảm Presentation Delay**: ảo hóa danh sách/bảng lớn (`@tanstack/react-virtual`), dùng CSS `content-visibility: auto` cho các phần nằm ngoài viewport, tránh ép Layout Thrashing và chỉ animate các thuộc tính chạy trên Compositor (`transform`, `opacity`).

**Detailed answer (EN):**
- **Why INP replaced FID**: FID measured only the delay before the *first* interaction started processing, ignoring event-handler execution and rendering. **INP** observes *all* click, tap, and key interactions across the entire page visit, measuring end-to-end latency until the **next visual paint** (target p75: **≤ 200ms**).
- **The 3 phases of INP**:
  1. **Input Delay**: waiting for an already-busy main thread (hydration, heavy third-party tags, background timers) to finish a Long Task (> 50ms).
  2. **Processing Duration**: running JS event callbacks and React reconciliation/commit work.
  3. **Presentation Delay**: browser style recalculation, layout (reflow), paint, and compositing—which spikes with massive DOM trees or forced synchronous layout (layout thrashing).
- **Field vs. Lab diagnostics**:
  - **Field (RUM + CrUX)** is ground truth: instrument `web-vitals/attribution` and the **Long Animation Frames (LoAF)** API to capture the exact target element, phase breakdown, and offending script at mobile p75.
  - **Lab**: profile real user interactions in Chrome DevTools under **4x–6x CPU throttling** (Lighthouse TBT only approximates load-time blocking).
- **Highest-leverage fixes in React/Next.js**:
  - **Input Delay**: shrink hydration JS with RSC and lazy-loading; defer or isolate third-party scripts.
  - **Processing Duration**: decouple urgent feedback from expensive re-renders with `useTransition`/`useDeferredValue`, yield mid-task with `await scheduler.yield()`, or offload heavy computation to Web Workers.
  - **Presentation Delay**: virtualize large tables/lists, apply `content-visibility: auto` to off-screen sections, eliminate layout thrashing, and animate only compositor properties (`transform`, `opacity`).

**Follow-up:**

#### fu-1
**VI:** `scheduler.yield()` khác gì với `setTimeout(fn, 0)` và `Promise.resolve().then(fn)` khi bạn muốn chia nhỏ một tác vụ JS nặng để cứu INP?
**EN:** How does `scheduler.yield()` differ from `setTimeout(fn, 0)` and `Promise.resolve().then(fn)` when breaking up a long JS task to improve INP?

**Trả lời:**
- **`Promise.resolve().then()` (Microtask) KHÔNG cứu được INP**: microtask queue được chạy cạn kiệt **trước khi** trình duyệt kịp xử lý sự kiện người dùng hay vẽ frame mới — nhường bằng microtask hoàn toàn không trả lại quyền cho main thread repaint.
- **`setTimeout(fn, 0)` (Macrotask) nhường được nhưng có nhược điểm ưu tiên**: nó đẩy phần việc tiếp theo xuống **cuối hàng đợi task** — nếu trang có nhiều script bên thứ ba hoặc timer đang xếp hàng, phần việc quan trọng của bạn có thể bị chen ngang và chậm hàng trăm ms (chưa kể giới hạn 4ms khi lồng nhau).
- **`scheduler.yield()` (API hiện đại trên Chromium)**: vừa trả lại main thread ngay cho **user input và browser paint**, vừa xếp phần việc tiếp theo (*continuation*) vào hàng đợi **ưu tiên cao hơn các macrotask thông thường mới đến** — giúp tác vụ gốc vừa mượt UI vừa hoàn thành nhanh nhất có thể.
- **Pattern dùng an toàn đa trình duyệt**: viết helper nhỏ dùng `scheduler.yield()` nếu trình duyệt hỗ trợ và tự fallback về `setTimeout(resolve, 0)` trên Safari/Firefox cũ.

**Answer (EN):**
- **`Promise.resolve().then()` (microtask) does NOT help INP**: the microtask queue drains completely *before* the browser handles pending input or paints the next frame.
- **`setTimeout(fn, 0)` yields, but loses queue priority**: it sends your continuation to the **back of the macrotask queue**, where third-party scripts or timers can cut in front of it (and nested timers clamp at ≥ 4ms).
- **`scheduler.yield()` gives the best of both worlds**: it lets pending high-priority user input and frame paints run immediately, then resumes your continuation **ahead of ordinary queued tasks**.
- **Cross-browser pattern**: wrap `scheduler.yield()` behind a tiny feature-detected utility that gracefully falls back to `setTimeout(resolve, 0)`.

#### fu-2
**VI:** API Long Animation Frames (`LoAF`) giúp ích gì hơn so với `Long Tasks API` cũ khi tìm thủ phạm gây INP kém ngoài production?
**EN:** How does the Long Animation Frames (`LoAF`) API improve upon the older `Long Tasks API` when debugging poor INP in production?

**Trả lời:**
- **Hạn chế của Long Tasks API cũ**: chỉ báo có một tác vụ JS kéo dài > 50ms ở origin nào (`self`, `cross-origin`), nhưng **không cho biết tên hàm, file script cụ thể** và **không đo được thời gian Style/Layout/Paint** đi kèm sau đó.
- **Sức mạnh của LoAF (`PerformanceLongAnimationFrameTiming`)**: đo trọn vẹn một khung hình chậm > 50ms bao gồm cả JS thực thi lẫn chi phí render (`styleAndLayoutStart`, `renderStart`), và cung cấp mảng **`scripts` chi tiết** gồm `sourceURL`, `sourceFunctionName`, `sourceCharPosition` và `invokerType` (event listener, promise resolve, classic script).
- **Kết hợp với `web-vitals` attribution**: khi một tương tác vượt 200ms trên máy của user thật, bạn có thể gửi kèm danh sách top LoAF scripts trùng khớp cửa sổ thời gian đó về RUM → xác định ngay thủ phạm là hàm lọc trong `ProductTable.tsx` hay một script quảng cáo của đối tác mà không cần đoán.
- **Chú ý bảo mật CORS**: để LoAF hiện chi tiết URL/hàm của script load từ CDN/domain khác, script đó cần header `Timing-Allow-Origin` phù hợp.

**Answer (EN):**
- **Limitations of the legacy Long Tasks API**: it only reported > 50ms JS tasks with coarse origin attribution (`self` vs. `cross-origin`) and missed rendering/layout time entirely.
- **What LoAF (`PerformanceLongAnimationFrameTiming`) adds**: it captures the entire slow frame (> 50ms) including `renderStart` and `styleAndLayoutStart`, plus a structured `scripts` array naming the exact `sourceURL`, `sourceFunctionName`, and `invokerType`.
- **Actionable production attribution**: correlating `web-vitals` INP entries with overlapping LoAF entries pinpoints whether a 450ms click came from your own React filter handler or a third-party tag manager script.
- **Cross-origin visibility**: scripts served from external CDNs require `Timing-Allow-Origin` headers to expose granular script attribution.

#### fu-3
**VI:** Khi người dùng bấm nút mở một modal phức tạp (chứa biểu đồ + bảng dữ liệu) và UI bị khựng 350ms trước khi modal hiện ra, bạn tối ưu như thế nào để INP giảm xuống dưới 100ms?
**EN:** When clicking a button to open a heavy modal (containing charts and a data table) freezes the UI for 350ms before appearing, how do you optimize INP down below 100ms?

**Trả lời:**
- **Vẽ phản hồi khung modal ngay trong frame đầu (Two-Phase Paint)**: khi click, chỉ cập nhật state nhẹ mở vỏ Modal + Skeleton ngay lập tức (render < 16ms) để trình duyệt paint xong frame đầu thật nhanh → INP ghi nhận ngay ở mốc ~30–60ms!
- **Đẩy nội dung nặng sang bước ưu tiên thấp hoặc lazy chunk**: bọc phần Chart + Table trong `React.lazy` + `<Suspense fallback={<ModalContentSkeleton />}>` và cập nhật trạng thái render phần nội dung nặng bên trong `startTransition` (hoặc sau khi khung modal đã mount).
- **Kiểm tra Layout Thrashing lúc mở Modal**: thư viện modal hoặc tooltip hay đọc `getBoundingClientRect()` đồng bộ ngay khi mount để canh vị trí trong lúc DOM vừa chèn node mới — hãy đảm bảo đo đạc và ghi style được gom tách (tránh đọc–ghi xen kẽ) và giảm bớt độ sâu DOM của bảng (virtualize nếu > 50 dòng).
- **Preload có chọn lọc khi hover/focus**: nếu nút mở modal hay được dùng, gọi `import('./HeavyChartModal')` lúc `onMouseEnter`/`onFocus` để tải sẵn chunk JS trước khi user thực sự click.

**Answer (EN):**
- **Paint the modal shell in frame 1 (two-phase rendering)**: on click, immediately toggle only the lightweight modal shell and skeleton (< 16ms) so the browser completes Next Paint rapidly—bringing INP down to ~30–60ms.
- **Defer heavy interior mounting**: code-split the chart/table via `React.lazy` + `<Suspense>` and schedule heavy data/table rendering inside `startTransition` so it doesn't block the initial click paint.
- **Eliminate mount-time layout thrashing**: audit positioning/focus-trap hooks for interleaved DOM reads (`getBoundingClientRect`) and writes, and virtualize tables exceeding ~50 visible rows.
- **Intent-based prefetching**: preload the lazy chunk on `onPointerEnter`/`onFocus` of the trigger button so the code is already warm by the time the user clicks.

---

### trend-006
<!-- meta: level=senior; tags=react,tanstack-query,server-state,race-condition -->
**VI:** Trong kiến trúc React hiện đại, tại sao nên tách **Server State** (TanStack Query / SWR) khỏi **Client State** (Zustand / Redux)? Giải thích `staleTime` vs `gcTime`, cách xử lý race condition khi user đổi bộ lọc nhanh, và pattern Optimistic Update có rollback an toàn.
**EN:** In modern React architecture, why should you separate **Server State** (TanStack Query / SWR) from **Client State** (Zustand / Redux)? Explain `staleTime` vs. `gcTime`, handling filter race conditions, and safe Optimistic Updates with rollback.

**Trả lời chi tiết:**
- **Bản chất khác biệt giữa Client State và Server State**:
  - **Client State** (modal mở/đóng, theme, bước hiện tại của wizard, dữ liệu form đang gõ dở): hoàn toàn đồng bộ, chỉ tồn tại ở máy người dùng, bạn là nguồn sự thật duy nhất (single source of truth).
  - **Server State** (danh sách đơn hàng, thông tin tài khoản, dữ liệu dashboard): bất đồng bộ, sở hữu bởi backend/DB, có thể bị người dùng khác sửa bất cứ lúc nào → thực chất client chỉ đang giữ một **bản cache tạm thời có vòng đời** cần deduplication, background refetch, retry, pagination và invalidation. Nhét Server State vào Redux/Zustand thủ công buộc bạn phải tự viết lại hàng trăm dòng quản lý `loading`/`error`/cache/race-condition rất dễ bug.
- **`staleTime` vs `gcTime` (trước đây là `cacheTime`) trong TanStack Query**:
  - **`staleTime`** *(mặc định `0ms`)*: khoảng thời gian dữ liệu được coi là **còn tươi (fresh)**. Khi còn fresh, mọi component mới mount đọc cùng `queryKey` sẽ lấy thẳng từ cache và **không gọi mạng lại**. Hết `staleTime`, dữ liệu chuyển sang `stale` — vẫn hiển thị ngay tức thì từ cache nhưng sẽ âm thầm refetch ở nền khi mount, focus cửa sổ hoặc reconnect.
  - **`gcTime`** *(mặc định `5 phút`)*: khoảng thời gian dữ liệu **không còn component nào đăng ký (inactive)** được giữ trong RAM trước khi bị thu gom xóa sạch. Nếu đặt `staleTime: 60_000` và `gcTime: 300_000`: quay lại trang trong 1 phút không gọi API; quay lại phút thứ 3 thấy ngay dữ liệu cũ + refetch nền; sau 5 phút không ai dùng thì giải phóng RAM và lần sau hiện skeleton.
- **Xử lý Race Condition khi user đổi filter/tab liên tục**:
  - Kịch bản lỗi: user chọn Filter A (API chậm 900ms), 100ms sau đổi sang Filter B (API nhanh 150ms) → nếu viết bằng `useEffect` đơn giản không cleanup, response của Filter A về sau sẽ **ghi đè lên màn hình đang chọn Filter B**.
  - **Giải pháp chuẩn**:
    1. Trong TanStack Query: đưa toàn bộ tham số lọc vào **`queryKey: ['orders', filters]`** (mỗi bộ lọc có ô cache độc lập nên không bao giờ ghi đè nhau) **VÀ** nhận `{ signal }` trong `queryFn` truyền thẳng vào `fetch(url, { signal })` để tự động hủy HTTP request cũ giúp giảm tải server.
    2. Nếu viết custom hook bằng `useEffect`: luôn dùng `AbortController` kết hợp cờ `cancelled` trong hàm cleanup.
- **Pattern Optimistic Update + Rollback chuẩn Senior trong `useMutation`**:
  ```ts
  useMutation({
    mutationFn: updateTaskTitle,
    onMutate: async (updated) => {
      // 1. Hủy các refetch đang chạy để không ghi đè optimistic data
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      // 2. Snapshot cache hiện tại để rollback nếu lỗi
      const previous = queryClient.getQueryData<Task[]>(["tasks"]);
      // 3. Cập nhật lạc quan vào cache
      queryClient.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === updated.id ? { ...t, title: updated.title } : t))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["tasks"], ctx.previous);
    },
    onSettled: () => {
      // 4. Đồng bộ lại với server kể cả thành công hay lỗi
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
  ```

**Detailed answer (EN):**
- **Why Server State differs fundamentally from Client State**:
  - **Client State** (active tab, modal state, unsaved draft) is synchronous and browser-owned.
  - **Server State** (orders, profiles, metrics) is asynchronous, remotely owned, and shared—the client only holds a **temporal cache** requiring deduplication, staleness tracking, retries, background revalidation, and invalidation. Managing it manually in Redux/Zustand recreates a bug-prone subset of TanStack Query.
- **`staleTime` vs. `gcTime` (formerly `cacheTime`)**:
  - **`staleTime`** *(default `0`)* controls how long cached data is considered **fresh** (no background refetch on remount/window focus). Once stale, cached data still renders immediately while revalidating in the background.
  - **`gcTime`** *(default 5 minutes)* controls how long **inactive** cache entries (zero active observers) stay in memory before garbage collection.
- **Eliminating out-of-order Race Conditions**:
  - Key queries strictly by every filter parameter (`['orders', { status, page, sort }]`) so responses from old filters write into their own isolated cache bucket rather than overwriting the current selection, and pass TanStack Query's `signal` into `fetch` to cancel obsolete network requests server-side too.
- **Safe Optimistic Update + Rollback lifecycle (`onMutate` → `onError` → `onSettled`)**:
  1. `cancelQueries` to stop in-flight refetches from clobbering optimistic state.
  2. Snapshot previous cache data before mutating.
  3. Apply the optimistic cache update.
  4. Restore the snapshot in `onError`, and call `invalidateQueries` in `onSettled` to guarantee eventual server truth.

**Follow-up:**

#### fu-1
**VI:** Khi có 2 mutation optimistic cùng sửa một danh sách liên tiếp trong lúc mạng chậm, vì sao `onError` rollback bằng snapshot đơn giản có thể gây mất thay đổi của mutation kia?
**EN:** When two optimistic mutations run concurrently against the same list on a slow network, why can naive snapshot rollback in `onError` clobber the other mutation?

**Trả lời:**
- **Kịch bản xung đột**: Mutation #1 (đổi tên Task A) chạy lúc t=0, snapshot list gốc `[A0, B0]`. Lúc t=100ms, Mutation #2 (đổi tên Task B) thành công cập nhật thành `[A1, B1]`. Lúc t=500ms, Mutation #1 lỗi và `onError` ghi đè cả list về snapshot `[A0, B0]` → **vô tình xóa luôn kết quả thành công của Task B!**
- **Giải pháp #1 — Rollback phẫu thuật theo đúng item (Surgical Revert)**: thay vì khôi phục nguyên mảng `previous`, chỉ hoàn tác đúng trường/phần tử của mutation bị lỗi (`old.map(t => t.id === failedId ? prevItem : t)`).
- **Giải pháp #2 — Giảm độ tranh chấp bằng `isMutating` trước khi `invalidateQueries`**: chỉ gọi `invalidateQueries` trong `onSettled` khi `queryClient.isMutating({ mutationKey }) === 1` (mutation cuối cùng đang bay vừa xong) để tránh các refetch trung gian kéo dữ liệu cũ làm nháy giao diện.
- **Giải pháp #3 — Đọc trạng thái pending trực tiếp từ `useMutationState` (TanStack Query v5)**: với các case đơn giản như thêm/xóa item, không sửa cache trực tiếp mà render kết hợp `serverData` + `pendingMutations` (tương tự `useOptimistic`) → hoàn toàn không bao giờ làm hỏng cache chung!

**Answer (EN):**
- **The clobbering bug**: Mutation 1 snapshots `[A0, B0]`, Mutation 2 succeeds updating the list to `[A1, B1]`, then Mutation 1 fails and blindly restores `[A0, B0]`—silently wiping out Mutation 2's committed change.
- **Surgical per-entity rollback**: instead of replacing the entire cached array, revert only the failed item's fields inside `setQueryData`.
- **Defer invalidation until the last mutation settles**: check `queryClient.isMutating({ mutationKey }) === 1` inside `onSettled` before invalidating so overlapping refetches don't cause flicker.
- **UI-level optimistic projection (`useMutationState`)**: in TanStack Query v5, deriving pending items directly from active mutation variables avoids mutating the shared query cache altogether, eliminating rollback races.

#### fu-2
**VI:** Khi dùng TanStack Query trong một ứng dụng React lớn, làm sao tổ chức `queryKey` và chiến lược cache invalidation để không bị rối hoặc quên invalidate?
**EN:** In a large React application using TanStack Query, how do you organize `queryKey` structures and cache invalidation so teams don't drift or miss invalidations?

**Trả lời:**
- **Query Key Factory + `queryOptions` chuẩn hóa theo từng domain**: đặt toàn bộ key và `queryFn` vào một module duy nhất (ví dụ `orderKeys = { all: ['orders'], lists: () => [...orderKeys.all, 'list'], list: (filters) => [...orderKeys.lists(), filters], detail: (id) => [...orderKeys.all, 'detail', id] }`) — tránh gõ chuỗi tay rải rác dễ lệch tên.
- **Tận dụng Prefix Matching theo cấu trúc phân cấp**: nhờ cấu trúc cây key chuẩn, khi tạo đơn mới chỉ cần `invalidateQueries({ queryKey: orderKeys.lists() })` là làm mới mọi biến thể filter/page của danh sách mà không đụng tới các trang chi tiết không liên quan.
- **Cập nhật thẳng cache chi tiết từ response mutation**: nếu API `PATCH /orders/:id` trả về luôn bản ghi `order` mới, gọi `setQueryData(orderKeys.detail(id), updatedOrder)` kết hợp `invalidateQueries(orderKeys.lists())` để trang chi tiết phản hồi 0ms mà vẫn giữ danh sách chuẩn xác.
- **Xóa sạch cache khi đăng xuất / đổi tenant (`queryClient.clear()`)**: một lỗi bảo mật thực tế cực phổ biến là user đăng xuất rồi đăng nhập tài khoản khác trên cùng trình duyệt nhưng vẫn thấy thoáng qua dữ liệu tài khoản cũ từ cache RAM của TanStack Query!

**Answer (EN):**
- **Centralized Query Key Factories & `queryOptions`**: colocate hierarchical keys (`['orders', 'list', filters]`, `['orders', 'detail', id]`) and `queryFn` definitions per domain module so callers never hand-type brittle key arrays.
- **Leverage hierarchical prefix invalidation**: structured keys let you invalidate `orderKeys.lists()` cleanly across all active filter permutations without needlessly refetching unrelated detail views.
- **Seed detail caches from mutation responses**: call `setQueryData(detailKey, response)` when a `PATCH`/`POST` returns the updated entity, pairing it with list invalidation for instant UI and consistent collections.
- **Always call `queryClient.clear()` on logout or tenant switch**: prevents a classic multi-account bug where the next user briefly sees the previous user's cached private data in memory.

#### fu-3
**VI:** Khi nào bạn dùng `placeholderData: keepPreviousData` thay vì `initialData` trong TanStack Query cho màn hình phân trang/tìm kiếm?
**EN:** When should you use `placeholderData: keepPreviousData` instead of `initialData` in TanStack Query for paginated tables or search screens?

**Trả lời:**
- **`placeholderData: keepPreviousData` (dành cho UX chuyển trang/đổi filter mượt)**: khi user bấm từ Trang 1 sang Trang 2, UI giữ nguyên bảng dữ liệu Trang 1 (kèm trạng thái làm mờ nhẹ dựa trên `isPlaceholderData`) thay vì giật trắng về skeleton, và **dữ liệu giữ tạm đó KHÔNG bị ghi nhầm vào cache của Trang 2**.
- **`initialData` (dữ liệu thật sự hợp lệ được đẩy vào cache)**: chỉ dùng khi bạn đã có dữ liệu thật của chính entity đó (ví dụ lấy preview từ danh sách đã tải để mở trang chi tiết, hoặc hydrate từ SSR) — lưu ý cần điền `initialDataUpdatedAt` để `staleTime` tính đúng độ cũ thay vì coi dữ liệu cũ từ 10 phút trước là vừa mới tải.
- **Bẫy với `keepPreviousData`**: nhớ vô hiệu hóa nút "Trang sau" hoặc các nút thao tác dòng dựa vào `isPlaceholderData` để tránh user bấm xóa nhầm dòng thuộc Trang 1 trong khi Trang 2 đang tải.

**Answer (EN):**
- **`placeholderData: keepPreviousData`**: ideal for pagination and live filters—it keeps Page 1 visible (typically slightly dimmed via `isPlaceholderData`) while Page 2 fetches, avoiding jarring skeleton flashes **without polluting Page 2's cache slot**.
- **`initialData`**: persists directly into the cache as real data for that key—use only when seeding from genuine prefetched/SSR data, and always pass `initialDataUpdatedAt` so staleness is calculated accurately.
- **Guard interactive controls**: disable pagination next-page buttons or row mutations while `isPlaceholderData` is true so users can't act on stale rows during a page transition.

---

### trend-007
<!-- meta: level=senior; tags=system-design,frontend,autocomplete,accessibility -->
**VI:** [Frontend System Design] Thiết kế một thành phần **Enterprise Autocomplete / Typeahead Search** (kiểu tìm kiếm toàn cục Google / GitHub / Shopee): trình bày kiến trúc từ tầng dữ liệu, caching, xử lý mạng, tối ưu hiệu năng tới Accessibility (WAI-ARIA Combobox).
**EN:** [Frontend System Design] Design an **Enterprise Autocomplete / Typeahead Search** component (Google / GitHub / e-commerce global search): cover architecture, data model, caching, network race conditions, performance, and WAI-ARIA Combobox accessibility.

**Trả lời chi tiết:**
- **Áp dụng khung RADIO (chuẩn đánh giá Frontend System Design 2026)**:
  1. **Requirements (Làm rõ yêu cầu trước khi vẽ)**: hỗ trợ tìm đa loại thực thể (sản phẩm, tài liệu, người dùng), độ trễ cảm nhận < 100ms, tối đa 10–20 gợi ý kèm highlight từ khóa khớp, điều hướng hoàn toàn bằng bàn phím, chống race condition, chịu được mạng yếu và dùng lại được như component thư viện.
  2. **Architecture (Tách 4 lớp rõ ràng)**:
     - **Input Controller**: nhận gõ phím (nhớ xử lý **IME composition** `onCompositionStart`/`onCompositionEnd` cho tiếng Việt Telex/VNI và CJK — tránh bắn API giữa chừng khi chữ đang gõ dở dấu!).
     - **Query Coordinator**: chuẩn hóa query (`trim`, collapse spaces, lowercase), áp dụng **adaptive debounce** (150–250ms), quản lý `AbortController` và theo dõi `latestRequestId`.
     - **Client Cache Layer**: **LRU Cache** giới hạn kích thước (ví dụ 100 entries, TTL 2–5 phút) khóa theo `(normalizedQuery, scope)` — giúp bấm Backspace gõ lùi hiển thị tức thì 0ms không tốn gọi mạng; nâng cao hơn có thể dùng **Prefix Cache / Fallback** (hiện tạm kết quả lọc cục bộ từ tiền tố `"rea"` trong lúc đang tải `"react"`).
     - **Results Popover & Accessibility Layer**: render danh sách gợi ý có highlight an toàn (tách mảng text + `<mark>`, không dùng `dangerouslySetInnerHTML` để tránh XSS!), đặt trong Portal/Floating UI tự tránh tràn viewport.
  3. **API Contract & Network Resilience**:
     - `GET /api/search/suggest?q=react&limit=10&scope=all` — backend trả về payload siêu gọn (`id`, `type`, `title`, `subtitle`, `url`, `matchRanges`), có hỗ trợ `Cache-Control: public, max-age=60` cho truy vấn công khai.
     - **Out-of-order protection**: hủy request cũ bằng `AbortController` **và** kiểm tra `requestSeq === latestSeq` khi nhận phản hồi (vì có trường hợp request cũ vừa hoàn tất ngay trước lúc abort).
     - **Empty / Loading / Error / Stale states**: hiện thanh tiến độ mảnh thay vì xóa sạch danh sách cũ khi đang tải ký tự mới (tránh nhấp nháy); phân biệt rõ *"Không có kết quả cho X"* vs *"Mất kết nối — Thử lại"*.
  4. **Accessibility chuẩn WAI-ARIA 1.2 Combobox**:
     - Trên phần tử `input`: `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded={isOpen}`, `aria-controls="listbox-id"`, và **`aria-activedescendant={activeOptionId}`** (giữ focus bàn phím luôn nằm ở ô nhập để user vừa gõ tiếp vừa di chuyển mũi tên lên/xuống được!).
     - Trên danh sách: `role="listbox"`; trên từng mục: `role="option"` + `aria-selected`.
     - Phím tắt chuẩn: `ArrowDown`/`ArrowUp` (vòng lặp + `scrollIntoView({ block: 'nearest' })`), `Enter` (chọn mục active), `Escape` (đóng menu, bấm lần 2 xóa input), và dùng một vùng `aria-live="polite"` ẩn để screen reader đọc *"Có 8 kết quả gợi ý"*.

**Detailed answer (EN):**
- **Structured via the RADIO framework**:
  1. **Requirements**: multi-entity suggestions, perceived latency < 100ms, keyword highlighting, full keyboard + screen-reader accessibility, race-condition safety, resilient error/empty states, and reusable API design.
  2. **Four-layer Component Architecture**:
     - **Input Controller**: handles controlled/uncontrolled value and **IME composition** (`compositionstart`/`compositionend`) so Vietnamese/CJK typing doesn't fire broken mid-character queries.
     - **Query Coordinator**: normalizes queries (`trim`, lowercase), applies debounce (150–250ms), and coordinates `AbortController` + monotonic sequence numbers.
     - **Client Cache Layer**: bounded **LRU cache** (e.g., 100 entries with TTL) keyed by `(normalizedQuery, scope)` so backspacing is instant (0ms); optionally filters cached prefix results optimistically while refined queries are in flight.
     - **Popover & Rendering Layer**: safe segment-based keyword highlighting (never raw `dangerouslySetInnerHTML`), collision-aware positioning via Floating UI / Portal.
  3. **API & Network Resilience**:
     - Lightweight payload (`id`, `type`, `title`, `matchRanges`) with CDN `Cache-Control` where public.
     - Double race-condition guard: abort superseded fetches **and** check monotonic request IDs before committing state.
     - Keep prior results visible with a subtle inline spinner during fast typing to prevent layout flicker.
  4. **WAI-ARIA 1.2 Combobox Accessibility**:
     - Input carries `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, and **`aria-activedescendant`** so DOM focus stays in the text field while arrow keys highlight options.
     - Listbox (`role="listbox"`) and options (`role="option"`, `aria-selected`) support `ArrowUp`/`ArrowDown` (with `scrollIntoView({ block: 'nearest' })`), `Enter`, `Escape`, and a polite `aria-live` status region announcing result counts.

**Follow-up:**

#### fu-1
**VI:** Khi người dùng dùng chuột di chuyển qua danh sách gợi ý và dùng phím mũi tên đan xen nhau, một bug UX rất hay gặp là "mouse hover giằng lại highlight của bàn phím". Bạn xử lý thế nào?
**EN:** When a user alternates between mouse hover and arrow keys in an autocomplete dropdown, mouse hover often hijacks keyboard selection during scrolling. How do you prevent this?

**Trả lời:**
- **Nguyên nhân bug**: khi user bấm `ArrowDown` khiến danh sách cuộn (`scrollIntoView`), một mục mới trôi qua ngay dưới vị trí con trỏ chuột đang đứng yên → trình duyệt bắn sự kiện `mouseenter`/`mouseover` giả, kéo highlight giật ngược lại vị trí con trỏ chuột!
- **Giải pháp chuẩn**: chỉ cập nhật `activeIndex` từ chuột trên **`onPointerMove` khi tọa độ `(clientX, clientY)` thực sự thay đổi** (hoặc đặt cờ `interactionMode: 'keyboard' | 'pointer'` — chuyển sang `'keyboard'` lúc bấm mũi tên và chỉ chuyển lại `'pointer'` khi phát hiện chuột thật sự di chuyển quá vài pixel).
- **Tránh lỗi `onBlur` đóng menu trước khi `onClick` trên option kịp chạy**: dùng `onMouseDown={(e) => e.preventDefault()}` trên container danh sách gợi ý (hoặc xử lý click bằng `onPointerDown` / kiểm tra `relatedTarget` trong `onBlur`) để giữ focus ổn định và không làm mất cú click chọn mục.

**Answer (EN):**
- **Root cause**: keyboard-driven `scrollIntoView` slides a new option underneath a stationary mouse pointer, firing spurious `mouseenter` events that snap the active highlight back under the cursor.
- **Fix**: track `interactionMode: 'keyboard' | 'pointer'` (or compare `(clientX, clientY)` deltas on `pointermove`), switching back to pointer-driven selection only when the cursor genuinely moves.
- **Prevent `blur`-before-`click` bugs**: call `e.preventDefault()` on `onMouseDown` of the listbox (or inspect `e.relatedTarget` in `onBlur`) so clicking an option doesn't dismiss the menu before the selection handler fires.

#### fu-2
**VI:** Giữa Debounce (chờ ngừng gõ 250ms) và Throttle (gửi đều mỗi 250ms), tại sao Autocomplete thường dùng Debounce — và trường hợp nào lại nên dùng kết hợp hoặc Adaptive Debounce?
**EN:** Between Debounce and Throttle, why does Autocomplete typically prefer Debounce—and when is a hybrid or adaptive strategy even better?

**Trả lời:**
- **Debounce** (200–300ms): cắt giảm tới 70–85% số request thừa khi user gõ nhanh cả một cụm từ `"typescript generics"`, bảo vệ backend Search (Elasticsearch/OpenSearch) khỏi quá tải và giảm chi phí. Nhược điểm: nếu user gõ liên tục rất chậm hoặc quá dài, họ không thấy gợi ý nào cho tới khi dừng hẳn.
- **Throttle** (hoặc leading-edge + trailing): cho cảm giác "live search" phản hồi sớm hơn khi user gõ dài, nhưng tốn nhiều truy vấn thừa hơn ở các ký tự đầu quá rộng (`"t"`, `"ty"`).
- **Adaptive / Hybrid Strategy trong hệ thống lớn**:
  - Đặt **`minLength = 2`** (hoặc hiện Recent/Trending searches cục bộ khi `q.length === 0`, 0 request).
  - Nếu query đã có trong **Client LRU Cache** → hiển thị ngay **0ms không cần debounce!**
  - Chưa có trong cache → dùng debounce ~150–200ms kết hợp `maxWait` ~500ms (tương đương hybrid debounce+throttle) để người gõ liên tục vẫn nhận được gợi ý định kỳ mà không spam server.

**Answer (EN):**
- **Debounce (200–300ms)**: cuts redundant search traffic by 70–85% while a user types a full phrase, protecting backend search clusters, at the cost of waiting until a brief pause.
- **Throttle**: delivers progressive live results during long continuous typing, but fires wasteful noisy queries on early partial prefixes.
- **Production hybrid approach**: render local recent/trending items at `q.length === 0`, bypass debounce entirely (**0ms**) on **LRU cache hits**, enforce `minLength >= 2`, and use a ~180ms debounce with a ~500ms `maxWait` cap on cache misses.

#### fu-3
**VI:** Làm sao highlight từ khóa khớp (bao gồm trường hợp tìm không dấu khớp tiếng Việt có dấu, ví dụ gõ `"dien thoai"` khớp `"Điện thoại"`) mà an toàn tuyệt đối chống XSS?
**EN:** How do you safely highlight matched substrings—including diacritic-insensitive Vietnamese matching (e.g., `"dien thoai"` matching `"Điện thoại"`)—without introducing XSS vulnerabilities?

**Trả lời:**
- **Tuyệt đối KHÔNG nối chuỗi HTML rồi đưa vào `dangerouslySetInnerHTML`**: chỉ cần tên sản phẩm hoặc query chứa `<img onerror=...>` là mở ngay lỗ hổng XSS.
- **Ưu tiên Backend trả về `matchRanges: Array<[start, end]>`**: công cụ tìm kiếm (Elasticsearch/Meilisearch/Typesense) vốn đã thực hiện phân tích dấu/stemming chuẩn xác; frontend chỉ việc cắt chuỗi gốc theo mảng index và render thành các React text node + `<mark>` hoàn toàn an toàn vì React tự escape text!
- **Nếu phải highlight phía Client cho tiếng Việt**: tách dấu bằng `str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")` đồng thời giữ bảng ánh xạ chỉ số (`normalizedIndex → originalIndex`) để tô đậm chính xác từng ký tự gốc có dấu (chú ý escape các ký tự đặc biệt Regex như `.`, `*`, `?`, `(`, `[` từ input người dùng để tránh crash hoặc ReDoS).

**Answer (EN):**
- **Never concatenate HTML strings into `dangerouslySetInnerHTML`**: raw string interpolation opens direct XSS vectors from untrusted query strings or catalog titles.
- **Prefer server-supplied `matchRanges` (`[start, end][]`)**: search engines already handle tokenization, synonyms, and diacritics; the client simply slices the original string into safe React text nodes and `<mark>` elements, relying on React's built-in text escaping.
- **Client-side diacritic-insensitive fallback**: normalize via Unicode NFD stripping combining marks (plus `đ → d`) while tracking an index map back to the original string, and always escape RegExp metacharacters in user input to prevent regex crashes or ReDoS.

---

### trend-008
<!-- meta: level=senior; tags=system-design,frontend,virtualization,infinite-scroll -->
**VI:** [Frontend System Design] Thiết kế một **Infinite Social Feed đa phương tiện** (kiểu Facebook / X / LinkedIn): giải quyết phân trang, virtualization cho chiều cao động, tối ưu ảnh/video, giữ vị trí cuộn (scroll restoration) và quản lý RAM khi cuộn hàng nghìn bài viết.
**EN:** [Frontend System Design] Design a media-rich **Infinite Social Feed** (Facebook / X / LinkedIn): cover pagination, dynamic-height virtualization, image/video optimization, scroll restoration, and memory budgets over thousands of posts.

**Trả lời chi tiết:**
- **1. Phân trang: Cursor-based Pagination (KHÔNG dùng Offset `page=5`)**:
  - News feed thay đổi từng giây — nếu dùng `OFFSET 20`, khi có 3 bài mới chèn lên đầu, trang kế tiếp sẽ **trả lại trùng 3 bài vừa xem** hoặc bỏ sót bài, đồng thời `OFFSET` sâu trên DB chạy cực chậm.
  - Dùng **Opaque Cursor** (`GET /api/feed?cursor=eyJ0cyI6...&limit=20`) trả về `{ items, nextCursor, hasMore }`. Ở client chuẩn hóa dữ liệu theo dạng normalized map (`postsById` + mảng `feedIds` có dedupe `Set`) để khi user bấm Like/Comment ở bất kỳ đâu (feed hay modal chi tiết), mọi nơi đồng bộ tức thì.
- **2. Dynamic-Height Virtualization & DOM Recycling**:
  - Render thẳng 2.000 bài viết sẽ tạo ra **> 80.000 DOM nodes** → trình duyệt tốn hàng trăm MB RAM, layout/style recalculation kéo INP lên > 600ms và làm văng tab Safari trên iOS!
  - Sử dụng **Windowing / Virtualization chiều cao động** (như `@tanstack/react-virtual` với `estimateSize` + `measureElement` qua `ResizeObserver`): chỉ giữ trong DOM ~15–25 bài quanh viewport (kèm `overscan: 5`), phần trên và dưới là khoảng đệm chiều cao ảo.
  - **Chống giật cuộn (Scroll Anchor Jump)**: khi một ảnh/video ở *phía trên* viewport tải xong và làm thay đổi chiều cao của item, phải giữ cố định điểm neo cuộn — tốt nhất là **backend trả luôn `width`/`height` (hoặc `aspectRatio`) của mọi ảnh/video trong JSON feed** để frontend đặt `aspect-ratio` ngay từ đầu → chiều cao bài viết gần như **ổn định 100%, CLS = 0**.
- **3. Chiến lược tải dữ liệu & Media thông minh**:
  - **Prefetch sớm trước khi chạm đáy**: đặt `IntersectionObserver` với `rootMargin: "800px"` (cách đáy ~2 màn hình) để kích hoạt tải trang kế tiếp trước khi user kịp thấy spinner.
  - **Tối ưu Ảnh & Video**: dùng `srcset`/`sizes` + định dạng AVIF/WebP + blurhash/LQIP placeholder; với **video autoplay**, chỉ cho phép tối đa **1 video có tỷ lệ hiển thị cao nhất trong viewport** (`IntersectionObserver` threshold ≥ 0.6) được play, tự động `pause()` và giải phóng buffer video khi cuộn ra xa (nhớ giới hạn số `<video>` element sống cùng lúc trên mobile để tránh chạm giới hạn decoder phần cứng).
- **4. Scroll Restoration & Ngân sách bộ nhớ (Memory Cap)**:
  - **Quay lại từ trang chi tiết bài viết**: lưu lại mảng `measuredHeights` + `scrollOffset` theo `history.state` / session store (và giữ data trong TanStack Query cache) để khi user bấm Back, Virtualizer phục hồi **đúng pixel cũ** ngay lập tức thay vì nhảy về đầu trang.
  - **Cơ chế "New Posts Available" banner**: không tự động chèn bài mới vào đầu feed làm đẩy đoạn user đang đọc trôi tuột; hiện nút nổi *"5 bài viết mới"* khi có cập nhật mới.
  - **Memory cap cho phiên cuộn cực dài**: nếu user cuộn quá sâu (ví dụ > 500–1.000 bài), dùng `maxPages` trong TanStack Query `useInfiniteQuery` để thu hồi trang quá xa hoặc dọn cache media đã rời viewport lâu.

**Detailed answer (EN):**
- **1. Cursor-based Pagination (never `OFFSET`)**:
  - Real-time feeds constantly prepend new posts; `OFFSET` pagination causes duplicate or skipped items and degrades DB performance at high depths.
  - Use opaque cursors (`?cursor=...&limit=20`) paired with a normalized client store (`postsById` + deduplicated `feedIds`) so likes/comments stay consistent across feed cards and detail modals.
- **2. Dynamic-Height Virtualization without Scroll Jumps**:
  - Rendering 2,000 raw posts creates 80k+ DOM nodes, spiking RAM and wrecking mobile INP.
  - Virtualize via `@tanstack/react-virtual` (`estimateSize` + `ResizeObserver` `measureElement`), mounting only ~15–25 viewport items plus overscan.
  - **Prevent scroll anchoring jumps and CLS**: return exact media `width`/`height` (or `aspectRatio`) in the feed API payload so every image/video reserves its exact box upfront.
- **3. Proactive Prefetching & Media Lifecycle**:
  - Trigger next-page fetch early via `IntersectionObserver` with `rootMargin: "800px"` so scrolling feels seamless.
  - Serve responsive AVIF/WebP (`srcset`/`sizes`) with BlurHash placeholders; use `IntersectionObserver` to play **at most one** visible video at a time and pause/unload off-screen media to stay within mobile hardware-decoder and memory limits.
- **4. Scroll Restoration & Memory Budgeting**:
  - Persist scroll offset and measured item heights per history entry alongside cached query pages so Back navigation restores the exact pixel position immediately.
  - Surface new posts via a floating *"New posts available"* pill instead of silently shifting content downward, and cap retained infinite-query pages (`maxPages`) on marathon scroll sessions.

**Follow-up:**

#### fu-1
**VI:** Khi ảo hóa (virtualize) một News Feed, người dùng bấm `Ctrl+F` (Find in Page) trên trình duyệt sẽ không tìm thấy các bài viết nằm ngoài viewport. Trade-off và giải pháp của bạn là gì?
**EN:** When you virtualize a social feed, browser `Ctrl+F` (Find in Page) cannot find posts that aren't currently mounted in the DOM. What are the trade-offs and solutions?

**Trả lời:**
- **Thừa nhận thẳng trade-off kỹ thuật**: Virtualization đánh đổi việc unmount các DOM node ngoài viewport để đổi lấy 60fps và RAM thấp — đó là giới hạn cố hữu của DOM virtualization.
- **Lựa chọn 1 — `content-visibility: auto` (phù hợp feed vừa ~100–300 bài)**: giữ node trong DOM nhưng báo trình duyệt bỏ qua Layout & Paint cho phần ngoài viewport (kèm `contain-intrinsic-size`), giúp **`Ctrl+F` và accessibility vẫn hoạt động nguyên vẹn** — tuy nhiên vượt quá ~500–1.000 bài giàu media thì vẫn tốn RAM hơn virtualization.
- **Lựa chọn 2 — Virtualization + In-App Search chuyên dụng (phù hợp feed vô hạn)**: cung cấp ô tìm kiếm ngay trong feed (lọc trên kho dữ liệu đã tải lẫn server search) và cho phép nhảy tới đúng `virtualizer.scrollToIndex(idx)`.
- **Lựa chọn 3 — `hidden="until-found"` (Chromium)**: cho phép trình duyệt tìm vào các vùng đang ẩn khi user bấm `Ctrl+F` và bắn sự kiện `beforematch` để mở ra, hữu ích cho các khối nội dung thu gọn/accordion dài.

**Answer (EN):**
- **Acknowledge the trade-off explicitly**: DOM virtualization sacrifices native `Ctrl+F` over unmounted rows in exchange for bounded DOM size, low RAM, and smooth INP.
- **Medium feeds (~100–300 items) — `content-visibility: auto`**: keeps nodes searchable via native `Ctrl+F` and accessible while skipping off-screen layout/paint (paired with `contain-intrinsic-size`), though very large media feeds still outgrow it.
- **Infinite feeds — Virtualization + dedicated in-app search**: provide fast in-feed search (client + server) that jumps directly via `virtualizer.scrollToIndex(index)`.
- **Collapsible long sections**: leverage `hidden="until-found"` and the `beforematch` event where supported so browser find-in-page can auto-reveal collapsed content.

#### fu-2
**VI:** Khi bài viết số 10 trong feed đang ảo hóa được người dùng bấm *"Xem thêm (Expand)"* hoặc mở khung bình luận làm chiều cao tăng thêm 400px, làm sao tránh làm nhảy vị trí đọc hoặc lỗi khoảng trống trắng?
**EN:** Inside a virtualized feed, when a user clicks *"See more"* or expands comments on post #10 (adding 400px of height), how do you prevent visual jumps or blank gaps?

**Trả lời:**
- **Đo lại động tự động bằng `ResizeObserver` (`measureElement`)**: thư viện virtualization hiện đại gắn `ResizeObserver` vào từng item đã mount — ngay khi chiều cao thực thay đổi từ 280px lên 680px, nó tự cập nhật offset của toàn bộ item từ #11 trở đi trong cùng frame.
- **Giữ vị trí neo nếu thay đổi xảy ra PHÍA TRÊN viewport**: nếu một thay đổi chiều cao diễn ra ở item có `item.start < scrollOffset` (ví dụ ảnh phía trên vừa load hoặc bài trên vừa tự thu gọn), virtualizer phải **cộng/trừ đúng phần chênh lệch `deltaHeight` vào `scrollTop`** (`shouldAdjustScrollPositionOnItemSizeChange`) để dòng chữ mắt user đang nhìn đứng im tuyệt đối!
- **Tách state expand theo `postId` ra ngoài component item**: vì item sẽ bị unmount khi cuộn ra xa rồi mount lại khi cuộn về, lưu `expandedPostIds: Set<string>` ở cấp feed (hoặc store) để user cuộn lên xuống không bị tự động thu gọn lại bài đang đọc dở.

**Answer (EN):**
- **Automatic re-measurement via `ResizeObserver`**: attach the virtualizer's `measureElement` ref to every row so height growth immediately recalculates downstream offsets.
- **Scroll-anchor compensation for above-viewport changes**: whenever an item whose start offset is *above* the current `scrollTop` resizes, adjust `scrollTop` by the exact `deltaHeight` so the user's current reading position stays rock-steady.
- **Hoist per-item UI state out of virtualized rows**: because virtualized rows unmount when scrolled off-screen, persist `expandedPostIds` and draft comment inputs in a parent map keyed by `postId` so scrolling away and back preserves user state.

#### fu-3
**VI:** Thiết kế Optimistic UI cho thao tác đăng bài mới (kèm tải ảnh) và Like/Comment ngay trên News Feed khi người dùng đang đi thang máy bị rớt mạng tạm thời?
**EN:** How do you design Optimistic UI for creating a new post (with image upload) and liking/commenting on a News Feed when the user briefly loses connectivity in an elevator?

**Trả lời:**
- **Phân biệt thao tác nhẹ (Like) vs thao tác nặng (Đăng bài kèm ảnh)**:
  - **Like**: cập nhật lạc quan ngay lập tức, đẩy vào hàng đợi offline ngắn hạn (IndexedDB / mutation queue có retry theo sự kiện `online`) và tự đồng bộ idempotent khi có mạng lại.
  - **Đăng bài kèm ảnh**: dùng `URL.createObjectURL(file)` hiển thị bản xem trước ngay đầu feed với thanh tiến độ upload (`status: "uploading" | "failed" | "published"`) — lưu ý nhớ gọi `URL.revokeObjectURL()` khi hoàn tất/xóa để tránh rò rỉ bộ nhớ!
- **Chống tạo bài trùng (Idempotency Key từ Client)**: gắn `clientRequestId` (UUID) ngay lúc user bấm Đăng; nếu mạng chập chờn khiến request timeout sau khi server đã lưu xong, lần retry vẫn gửi đúng `clientRequestId` đó để backend trả về bài đã tạo thay vì đăng trùng 2 bài giống hệt nhau.
- **Trạng thái lỗi rõ ràng + Nút thử lại cục bộ**: nếu upload thất bại hẳn sau retry, giữ nguyên bài nháp ở đầu feed kèm badge đỏ *"Chưa gửi được — Thử lại / Xóa"* thay vì âm thầm xóa mất công sức bài viết dài user vừa soạn.

**Answer (EN):**
- **Tailor UX to mutation weight**: queue lightweight likes optimistically for automatic idempotent retry on reconnect; for media posts, render an immediate local preview via `URL.createObjectURL(file)` with explicit `uploading`/`failed`/`published` states (and call `URL.revokeObjectURL` on cleanup to prevent memory leaks).
- **Client-generated idempotency keys**: attach a stable `clientRequestId` UUID at submit time so retries after flaky-network timeouts never create duplicate posts on the server.
- **Never discard user effort on failure**: if retries exhaust, keep the failed post card pinned at the top with clear *"Failed to send — Retry / Discard"* actions rather than silently dropping the user's draft.

---

### trend-009
<!-- meta: level=senior; tags=architecture,micro-frontends,monorepo,scaling -->
**VI:** [Frontend Architecture] Sáu team (~40 kỹ sư) cùng phát triển trên một codebase React/Next.js, CI mất 25 phút và hay xung đột khi deploy. Bạn chọn **Monorepo (Modular Monolith)** hay **Micro-Frontends**? So sánh **Module Federation** vs **Next.js Multi-Zones** vs **iframes**.
**EN:** [Frontend Architecture] Six teams (~40 engineers) share one React/Next.js codebase, CI takes 25 minutes, and deployments queue up. Do you choose a **Monorepo (Modular Monolith)** or **Micro-Frontends**? Compare **Module Federation**, **Next.js Multi-Zones**, and **iframes**.

**Trả lời chi tiết:**
- **Câu trả lời thể hiện tầm Senior/Staff — Hỏi bài toán tổ chức TRƯỚC khi chọn công nghệ**:
  - **Micro-Frontends (MFE) KHÔNG phải thuốc chữa cho "CI chậm" hay "code rối"!** Nếu cả 6 team cùng dùng React/Next.js, cùng 1 Design System và không bắt buộc phải phát hành hoàn toàn độc lập mỗi giờ, thì nhảy vào MFE chỉ khiến bạn đánh đổi một vấn đề build chậm lấy 10 vấn đề vận hành phức tạp hơn (lệch phiên bản React, tải trùng bundle, khó test tích hợp E2E, vỡ SSR, debug xuyên repo).
  - **Bước 1 thường có ROI cao nhất — Modular Monolith trong Monorepo (Turborepo / Nx)**:
    - Tách codebase thành các package theo **vertical domain** (`packages/checkout`, `packages/catalog`, `packages/ui`, `packages/auth`) kèm **ESLint module boundaries** cấm import chéo nội bộ.
    - Bật **Remote Build Caching + Affected CI** (chỉ build & test đúng package bị ảnh hưởng bởi PR) + đổi bundler sang Turbopack/Rspack → cắt CI từ 25 phút xuống còn **3–5 phút** mà vẫn giữ 100% type-safety end-to-end, 1 bản React duy nhất và refactor toàn hệ thống trong 1 PR!
- **Khi nào Micro-Frontends THỰC SỰ xứng đáng**:
  - Có nhiều vertical lớn tách biệt rõ ràng (ví dụ `/storefront`, `/seller-portal`, `/checkout`, `/admin`) cần **chu kỳ deploy độc lập hoàn toàn** (team Checkout deploy nóng 10 lần/ngày không bị chặn bởi PR lỗi của team Marketing), cần **cô lập lỗi (blast radius)** nghiêm ngặt, hoặc buộc phải migrate dần từ framework cũ (Angular/Vue/Legacy SPA) sang React/Next.js.
- **So sánh 3 kiến trúc Micro-Frontend phổ biến**:
  | Tiêu chí | Next.js Multi-Zones (Route-level SSR) | Module Federation (Runtime JS Composition) | iframes |
  |---|---|---|---|
  | **Cơ chế** | Nhiều app Next.js độc lập ghép dưới 1 domain qua proxy/rewrite theo prefix route (`/shop`, `/checkout`) | Host tải động remote bundle (`remoteEntry`) lúc runtime và chia sẻ dependency (React singleton) | Nhúng trang độc lập hoàn toàn qua thẻ `iframe` |
  | **Điểm mạnh** | SSR/SEO trọn vẹn, cô lập lỗi & công nghệ gần như tuyệt đối, triển khai cực gọn | Chuyển màn hình mượt dạng SPA (soft navigation), ghép nhiều widget từ nhiều team trên **cùng 1 trang** | Cô lập CSS/JS/bảo mật mạnh nhất (phù hợp nhúng app bên thứ 3) |
  | **Đánh đổi lớn** | Hard navigation (tải lại trang) khi nhảy giữa các zone; phải đồng bộ header/footer chung | Phức tạp version mismatch của shared libs, SSR/RSC khó hơn nhiều, rủi ro runtime breakage nếu remote đổi contract | Kém SEO, khó đồng bộ URL/history, khó làm modal/dropdown tràn ra ngoài khung, kém accessibility |
- **Nguyên tắc thiết kế khi triển khai MFE**: giữ **giao tiếp giữa các MFE ở mức tối thiểu** (ưu tiên URL query params, custom browser events hoặc hợp đồng session mỏng; tuyệt đối tránh một global Redux store chung khổng lồ), cô lập CSS (prefix Tailwind / CSS Modules / Design Tokens), và bọc mỗi remote module trong `ErrorBoundary` có fallback độc lập.

**Detailed answer (EN):**
- **Lead with organizational diagnosis before picking architecture**:
  - **Micro-Frontends do NOT fix slow CI or tangled code.** If all 6 teams share React/Next.js and one design system, jumping straight to MFEs trades a 25-minute CI pipeline for version-skew bugs, duplicate bundles, complex SSR, and fragile cross-repo E2E testing.
  - **High-ROI first move — Modular Monolith in a Monorepo (Turborepo / Nx)**: enforce vertical domain packages with lint module boundaries, enable **affected-only CI + remote build caching**, and move to faster toolchains (Turbopack/Rspack)—often cutting CI from 25 min to ~4 min while keeping atomic refactors, shared types, and zero duplicate React runtimes.
- **When Micro-Frontends genuinely earn their complexity**: truly independent release cadences across isolated business verticals, strict fault isolation (checkout never blocked by marketing), or gradual strangler-fig migrations from legacy frameworks.
- **Comparing the 3 MFE approaches**:
  - **Next.js Multi-Zones**: full SSR/SEO and clean app isolation by URL prefix (`/shop`, `/checkout`), trading off soft client transitions across zone boundaries and requiring shared shell/header synchronization.
  - **Module Federation**: supports seamless SPA routing and multi-team widgets on the same page with shared singletons, at the cost of runtime version-skew risk, harder SSR/RSC integration, and stricter contract governance.
  - **iframes**: unmatched CSS/JS/security isolation (ideal for untrusted third-party embeds), but poor SEO, awkward deep-linking, accessibility friction, and clipped overlays/modals.
- **MFE guardrails**: minimize cross-app coupling (URL state, lightweight typed events, thin auth contract—never a shared monolith Redux store), isolate CSS with prefixes/tokens, and wrap every remote in an `ErrorBoundary`.

**Follow-up:**

#### fu-1
**VI:** Trong kiến trúc Module Federation, lỗi "Shared Dependency Version Mismatch" (ví dụ Host chạy React 19, Remote chạy React 18 hoặc 2 bản React cùng tải) xảy ra ra sao và phòng tránh thế nào?
**EN:** In Module Federation, how do shared-dependency version mismatches (e.g., Host on React 19, Remote on React 18, or duplicate React instances) break apps, and how do you prevent them?

**Trả lời:**
- **Hậu quả khi tải 2 bản React cùng lúc**: React Hooks dựa vào một **dispatcher nội bộ duy nhất** — nếu Host và Remote dùng 2 instance React khác nhau, app lập tức crash với lỗi kinh điển *"Invalid hook call"* hoặc mất toàn bộ `React.Context` (Auth/Theme/Router context của Host trả về `undefined` trong Remote!).
- **Cấu hình `singleton: true` & `requiredVersion` hợp lý**: đánh dấu `react`, `react-dom`, router và design-system context là `singleton: true` để trình duyệt chỉ tải đúng 1 instance; đặt `strictVersion: false` với cảnh báo telemetry để tránh sập trắng khi lệch patch/minor nhẹ, đồng thời quy định chính sách **N-1 compatibility** cho major upgrade.
- **Contract Testing & Canary Manifest Rollout**: chạy bài test tích hợp tự động trên môi trường Staging ghép Remote mới với Host hiện tại trước khi cập nhật manifest production; hỗ trợ **instant rollback** bằng cách trỏ manifest về URL bản build cũ bất biến (immutable CDN URL) trong vài giây.

**Answer (EN):**
- **Why duplicate React breaks immediately**: React hooks rely on a single internal dispatcher and context identity—loading two React instances triggers *"Invalid hook call"* crashes or causes Host providers (Auth, Theme, QueryClient) to return `undefined` inside Remotes.
- **Enforce `singleton: true` for runtime-shared libraries**: configure `react`, `react-dom`, routing, and context-bearing packages as singletons with aligned semver ranges and a formal cross-team upgrade window.
- **Contract tests & immutable manifest rollbacks**: validate every Remote release against the live Host in CI/staging, publish immutable versioned CDN bundles, and flip a runtime manifest pointer for instant rollbacks on regression.

#### fu-2
**VI:** Khi chia sẻ một Design System (UI Library) cho 6 team (dù là Monorepo hay Micro-Frontends), làm sao tránh tình trạng cập nhật Design System làm vỡ giao diện của 5 team còn lại?
**EN:** When sharing a Design System across 6 teams (in either a Monorepo or Micro-Frontends), how do you ship updates without breaking the other 5 teams?

**Trả lời:**
- **Tách Design Tokens khỏi Components**: thay đổi màu sắc, spacing, typography qua CSS custom properties (tokens) có semantic naming (`--color-surface-primary`) giúp đồng bộ nhận diện dễ dàng mà không phá API component.
- **Visual Regression Testing (Chromatic / Playwright screenshots) trên mọi PR Design System**: tự động chụp và so sánh pixel toàn bộ Storybook stories (cả light/dark, mobile/desktop) để phát hiện sai lệch CSS ngoài ý muốn trước khi merge.
- **SemVer nghiêm ngặt + Codemod cho Breaking Change**: không bao giờ phá prop cũ đột ngột — đánh dấu `@deprecated` kèm cảnh báo dev ở bản minor, cung cấp **codemod** (jscodeshift/ts-morph) để các team nâng cấp tự động trong 1 lệnh khi ra bản major.
- **Chiến lược trong Monorepo vs MFE**: trong Monorepo có thể nâng cấp nguyên tử (atomic upgrade) hoặc cho phép migrate dần bằng phiên bản song song (ví dụ `Button` mới bên cạnh `LegacyButton`); trong MFE, tránh chia sẻ quá nhiều component phức tạp làm runtime singleton (dễ kẹt nâng cấp cả tổ chức) — chỉ giữ mỏng tầng tokens/core primitives và để từng MFE bundle bản UI của mình khi cần độc lập tuyệt đối.

**Answer (EN):**
- **Separate semantic Design Tokens from UI components**: distribute color, spacing, and typography via CSS variables so brand/theme updates roll out cleanly without breaking component props.
- **Automated Visual Regression Testing**: run pixel-diff checks (Chromatic or Playwright visual snapshots) across Storybook states on every Design System PR.
- **Strict SemVer + deprecation windows + codemods**: deprecate props gracefully in minor releases and ship automated codemods (`jscodeshift`/`ts-morph`) for major upgrades.
- **Avoid over-sharing runtime singletons in MFEs**: bundling a team's own SemVer-pinned UI library (with scoped CSS/tokens) often beats forcing all 6 teams to upgrade a runtime-shared component library in lockstep.

#### fu-3
**VI:** Với Next.js Multi-Zones, làm sao chia sẻ trạng thái đăng nhập (Auth), đồng bộ Header/Navigation và tối ưu cảm giác chuyển trang khi nhảy giữa 2 zone?
**EN:** With Next.js Multi-Zones, how do you share authentication, keep the shared Header/Navigation consistent, and minimize the jarring feel of hard navigations between zones?

**Trả lời:**
- **Chia sẻ Auth liền mạch qua Cookie cùng Root Domain**: đặt session cookie `HttpOnly; Secure; SameSite=Lax; Path=/` (trên cùng domain `app.example.com` hoặc `.example.com`) — vì tất cả các zone cùng đứng sau một domain/reverse proxy, mọi zone tự động nhận đúng cùng phiên đăng nhập mà không cần đồng bộ token phức tạp.
- **Đồng bộ Header/Footer bằng Shared Versioned Package + Dynamic Config**: phát hành `@company/shell-ui` chung (chứa Header/Footer/Navigation) và tải danh sách menu/trạng thái badge (như số lượng giỏ hàng) qua một API mỏng/edge cache chung để khi đổi link menu không phải đợi tất cả 6 zone build lại cùng lúc.
- **Giảm cảm giác "giật trang" khi hard navigation**: chỉ đặt ranh giới Zone tại các **điểm chuyển ngữ cảnh tự nhiên** (ví dụ từ Trang chủ/Catalog sang Checkout hoặc sang Trang quản trị Seller — nơi user vốn chấp nhận chuyển trang), đồng thời tận dụng **Speculation Rules API** (`prerender` / `prefetch` các link xuyên zone phổ biến) và **Cross-Document View Transitions** (`@view-transition { navigation: auto; }`) để trình duyệt chuyển cảnh mượt gần như SPA!

**Answer (EN):**
- **Seamless shared authentication**: because all zones sit behind one domain/proxy, a shared `HttpOnly; Secure; SameSite=Lax; Path=/` session cookie authenticates every zone automatically.
- **Consistent navigation shell**: share a lightweight `@company/shell` package driven by a remote/edge-cached nav config so menu updates propagate without forcing all zones to redeploy simultaneously.
- **Smooth cross-zone transitions**: draw zone boundaries at natural context shifts (Catalog → Checkout → Account), and layer **Speculation Rules API** prefetching/prerendering plus **Cross-Document View Transitions** so hard navigations feel nearly instantaneous.

---

### trend-010
<!-- meta: level=senior; tags=ai-assisted-coding,code-review,testing,engineering-craft -->
**VI:** Xu hướng phỏng vấn 2025–2026 tại Big Tech & nhiều công ty Product (Meta, các startup AI-native, thảo luận sôi nổi trên r/ExperiencedDevs) có vòng **AI-Assisted Coding & Review Code do AI sinh ra**. Là kỹ sư Senior, bạn kiểm tra, phản biện và đặt guardrails gì khi review PR có code do AI tạo ra?
**EN:** A major 2025–2026 interview trend (Meta, AI-native startups, and r/ExperiencedDevs discussions) is **AI-Assisted Coding & Reviewing AI-Generated Code**. As a Senior engineer, how do you audit AI-generated PRs and build team guardrails?

**Trả lời chi tiết:**
- **Tại sao phỏng vấn Senior giờ hay kiểm tra kỹ năng Review Code AI**: AI sinh code trông cực kỳ bóng bẩy, đặt tên biến đẹp, viết comment dài và thường chạy qua được happy path — nhưng chính vẻ ngoài "có vẻ chuẩn" này khiến reviewer mất cảnh giác trước các **lỗi âm thầm cực kỳ nguy hiểm** (silent bugs). Người phỏng vấn muốn đánh giá **khả năng tư duy kiến trúc, phát hiện edge case và bảo vệ độ tin cậy hệ thống** chứ không chỉ tốc độ gõ code.
- **Checklist 6 điểm mù kinh điển của Code do AI sinh ra (đặc biệt trong React/TypeScript/Node.js)**:
  1. **Ảo giác API / hành vi phiên bản cũ (Version Drift & Hallucinated Flags)**: dùng cú pháp Next.js 14 cũ (`fetch` tưởng tự cache), dùng prop/hook đã deprecated, hoặc bịa ra một option không tồn tại trong thư viện (TypeScript cấu hình lỏng lẻo sẽ bỏ lọt).
  2. **Lỗi bất đồng bộ, Race Condition & Memory Leak**: `useEffect` gọi API không có `AbortController`/cleanup, `setInterval`/event listener không gỡ khi unmount, stale closure trong callback, hoặc bỏ qua `await` trong vòng `forEach`.
  3. **Lỗ hổng bảo mật tinh vi**: tự tin dùng `dangerouslySetInnerHTML`, quên kiểm tra quyền sở hữu tài nguyên (BOLA/IDOR) trong Server Action/API endpoint mới, tin vào input client mà không validate Zod ở server, dùng regex dễ dính ReDoS, hoặc log nhầm token/PII.
  4. **Hiệu năng & CSDL (N+1 / Re-render bão)**: viết `await Promise.all(ids.map(id => db.find(id)))` gây N+1 hoặc làm cạn connection pool; tạo object/store selector mới trên mỗi render; tải nguyên thư viện nặng (`lodash`, `moment`) chỉ để làm 1 phép tính nhỏ.
  5. **Over-engineering & Mã chết (Plausible Bloat)**: tạo ra 4 lớp abstraction/wrapper thừa không giải quyết yêu cầu nào, viết lại helper đã tồn tại sẵn trong codebase, hoặc nuốt lỗi bằng `try { ... } catch { return null; }` làm che giấu sự cố production!
  6. **Test "tự sướng" (Tautological Tests)**: AI cực kỳ hay viết unit test mock hết toàn bộ logic rồi assert lại đúng dữ liệu vừa mock — test xanh 100% nhưng không hề chứng minh code chạy đúng khi điều kiện biên xảy ra.
- **Xây dựng Guardrails ở cấp Team (chuyển gánh nặng kiểm tra sang máy móc)**:
  - **Strict TypeScript (`strict: true`, cấm `any`, `noUncheckedIndexedAccess`) + ESLint chặt** (`react-hooks/exhaustive-deps`, cấm `dangerouslySetInnerHTML` không qua sanitize, kiểm tra module boundaries).
  - **PR Hygiene**: bắt buộc PR nhỏ tập trung 1 mục đích, tác giả PR **chịu trách nhiệm 100%** giải thích được từng dòng code & trade-off trong phần mô tả (không chấp nhận "PR 2.000 dòng do AI gen rồi nhờ review").
  - **Test tập trung vào hành vi & edge case**: ưu tiên Integration Test (React Testing Library + MSW) và contract test trên luồng thật thay vì chỉ nhìn vào con số % line coverage.

**Detailed answer (EN):**
- **Why AI-code review rounds are surging**: AI produces clean-looking, well-commented code that passes happy paths while hiding **high-severity silent defects**. Senior loops test architectural discernment, adversarial thinking, and systems ownership—not raw typing speed.
- **Six classic AI-generated code blind spots to audit**:
  1. **Version drift & hallucinated APIs**: outdated framework defaults (e.g., Next.js 14 caching assumptions), deprecated flags, or non-existent library options slipping past loose TypeScript configs.
  2. **Async bugs, race conditions & leaks**: missing `AbortController`/effect cleanup, stale closures, uncleaned subscriptions, or `async` callbacks inside `Array.forEach`.
  3. **Subtle security flaws**: missing object-level authorization (IDOR/BOLA) in new API/Server Actions, unvalidated payloads, unsafe `dangerouslySetInnerHTML`, ReDoS-prone regexes, or accidental PII/token logging.
  4. **Hidden performance & DB traps**: N+1 queries inside loops, connection-pool exhaustion, unbounded re-renders, or importing massive dependencies for trivial helpers.
  5. **Plausible bloat & swallowed errors**: unnecessary abstraction layers, duplicating existing repo utilities, or silent `catch {}` blocks that hide production outages.
  6. **Tautological tests**: AI frequently writes heavily mocked unit tests that merely assert mock return values—100% green while testing zero real behavior.
- **Team-level guardrails**:
  - Push mechanical checks to CI: strict TypeScript (`noUncheckedIndexedAccess`, zero `any`), security/React ESLint rules, bundle-size budgets, and static SAST scanners.
  - Enforce **PR authorship accountability** (small focused PRs; authors must explain every trade-off) and prioritize behavioral integration tests (RTL + MSW) over vanity line-coverage numbers.

**Follow-up:**

#### fu-1
**VI:** Trong vòng phỏng vấn thực hành có cho phép dùng AI (AI-assisted live coding), nhà tuyển dụng thực sự chấm điểm những tiêu chí nào?
**EN:** In an AI-assisted live coding interview round, what signals are interviewers actually grading?

**Trả lời:**
- **Tư duy phân rã bài toán & định nghĩa hợp đồng trước khi prompt**: ứng viên mạnh luôn làm rõ requirements, edge cases, cấu trúc dữ liệu và kiến trúc trước — dùng AI như cặp đôi triển khai nhanh từng phần rõ ràng, thay vì dán nguyên đề bài vào AI rồi ngồi đợi.
- **Khả năng kiểm chứng & debug độc lập**: đọc kỹ từng đoạn code AI sinh ra, chỉ thẳng chỗ AI làm sai (ví dụ thiếu xử lý race condition, sai độ phức tạp $O(n^2)$), tự viết test kiểm tra edge case và trực tiếp sửa tay khi AI loay hoay.
- **Kiểm soát phạm vi & chất lượng (Steerability)**: biết lúc nào dừng AI lại khi nó bắt đầu sinh thừa code, giữ code gọn gàng đúng yêu cầu, và giải thích trôi chảy lý do đằng sau mọi quyết định kỹ thuật khi interviewer hỏi xoáy.
- **Red flag làm rớt ngay**: copy-paste mù quáng không đọc, không giải thích được đoạn code vừa dán vào hoạt động ra sao, hoặc rơi vào vòng lặp *"dán lỗi vào AI → AI sửa hỏng chỗ khác → dán tiếp"* mà không tự suy luận nguyên nhân gốc.

**Answer (EN):**
- **Problem decomposition before prompting**: strong candidates clarify requirements, edge cases, and data structures upfront, steering AI on well-scoped pieces rather than pasting the entire prompt blindly.
- **Critical verification & independent debugging**: reading generated code line-by-line, spotting subtle flaws ($O(n^2)$ traps, missing cancellations), writing edge-case tests, and taking over manually when AI gets stuck.
- **Tight scope control**: rejecting AI over-engineering and fluently defending every design trade-off under follow-up questioning.
- **Instant red flags**: blind copy-pasting, inability to explain generated code, or entering a helpless *"paste stack trace → accept random diff"* loop without diagnosing root cause.

#### fu-2
**VI:** Khi AI sinh một bộ Unit Test cho component React, dấu hiệu nào cho thấy test đó "chất lượng kém / vô giá trị" và bạn yêu cầu sửa lại theo tiêu chuẩn nào?
**EN:** When AI generates a React unit test suite, what are the red flags of low-value tests, and what standard do you enforce instead?

**Trả lời:**
- **Dấu hiệu test kém chất lượng**: (1) mock luôn cả module đang cần test hoặc mock sâu vào internal state/hooks; (2) query DOM bằng `container.querySelector('.btn-primary')` hay `data-testid` tràn lan thay vì vai trò accessibility (`getByRole`, `getByLabelText`); (3) dùng `fireEvent` rời rạc thay cho `userEvent` (bỏ qua toàn bộ chuỗi focus/blur/keyboard thật); (4) chỉ test đúng happy path mà bỏ sạch trạng thái loading, lỗi mạng, dữ liệu rỗng và double-click.
- **Tiêu chuẩn bắt buộc của team (React Testing Library + MSW)**:
  - Test theo **hành vi người dùng nhìn thấy** ("khi gõ X và bấm Gửi → hiện spinner → khi API trả 500 → hiện banner lỗi và giữ nguyên chữ user đã gõ").
  - Giả lập ở **ranh giới mạng (MSW — Mock Service Worker)** thay vì mock hàm `fetch`/`axios` bên trong hook, giúp kiểm chứng trọn vẹn cả tầng serialize/parse/TanStack Query.
  - Mỗi bug sửa trên production phải kèm ít nhất **1 regression test fail trước khi fix và pass sau khi fix** (không bao giờ tin test luôn xanh ngay lần chạy đầu mà chưa từng thấy nó fail!).

**Answer (EN):**
- **Low-value test red flags**: over-mocking internal implementation details, fragile CSS selector queries instead of accessible roles (`getByRole`/`getByLabelText`), using raw `fireEvent` instead of realistic `userEvent`, and testing only happy paths while skipping loading, network errors, and edge inputs.
- **Team standard (RTL + MSW)**: assert user-visible behavior end-to-end across components, mock at the **network boundary with MSW** (preserving real fetch/React Query/serialization paths), and verify every regression test fails before the fix and passes after.

#### fu-3
**VI:** Một câu hỏi mới rất hay gặp trên r/ExperiencedDevs để chống ứng viên "học thuộc / dùng AI nhắc bài": *"Nếu cho bạn quay lại 2 tuần ở dự án gần nhất để sửa một quyết định kiến trúc mà bạn hối tiếc nhất, bạn sẽ sửa gì?"* — Bạn cấu trúc câu trả lời thế nào cho ấn tượng?
**EN:** A popular anti-scripted question on r/ExperiencedDevs is: *"If I gave you two weeks at your most recent role to fix one architectural regret, what would you change?"* How do you structure a high-signal Senior answer?

**Trả lời:**
- **Chọn một quyết định kỹ thuật THẬT, có đánh đổi rõ ràng (không giả vờ khiêm tốn kiểu "code tôi quá hoàn hảo")**: ví dụ từng đặt nhầm Server State vào Redux/Context toàn cục, từng chọn Offset pagination thay vì Cursor cho bảng lớn, hoặc từng tách abstraction sớm làm mọi thay đổi sau đó tốn gấp đôi công.
- **Trình bày bối cảnh hợp lý lúc ra quyết định ban đầu**: giải thích *vì sao lúc đó quyết định đó có lý* (deadline MVP, quy mô dữ liệu lúc đầu còn nhỏ, team chưa quen công cụ) → chứng tỏ bạn biết tư duy theo ngữ cảnh chứ không chỉ trích mù quáng quá khứ.
- **Chỉ rõ triệu chứng đau thực tế khi hệ thống lớn lên (có số liệu)**: ví dụ *"6 tháng sau khi lượng bản ghi tăng 20×, trang dashboard tụt INP lên 480ms và mỗi lần thêm filter tốn 3 ngày sửa 5 file reducer"*.
- **Kế hoạch 2 tuần thực tế (không mơ mộng "đập đi viết lại cả app")**: nêu rõ lộ trình **migrate tăng dần (strangler pattern)** an toàn, giữ tương thích ngược, có metric đo trước/sau và rút ra bài học áp dụng cho dự án tiếp theo.

**Answer (EN):**
- **Pick a real, substantive architectural trade-off**: e.g., storing server cache in a monolithic client store, choosing offset pagination for a fast-growing table, or premature abstraction that slowed feature velocity.
- **Explain the original rationale fairly**: show why the decision made sense under initial constraints (tight MVP timeline, smaller data scale) rather than blindly bashing past choices.
- **Quantify the pain at scale**: cite concrete symptoms (e.g., INP degrading to 480ms, 3-day friction to add simple filters, recurring stale-data bugs).
- **Propose a realistic 2-week incremental plan**: focus on safe strangler-fig refactoring with backwards compatibility and measurable before/after metrics—never a fantasy "rewrite the whole app in two weeks."

---

### trend-011
<!-- meta: level=senior; tags=design-system,react,headless-ui,component-api -->
**VI:** Thiết kế Component API và **Multi-Brand Headless Design System** ở tầm Senior (ví dụ `Select`, `Tabs`, `Dialog` dùng chung cho nhiều sản phẩm): bạn áp dụng Compound Components, Controlled vs Uncontrolled, Accessibility primitives và Design Tokens như thế nào?
**EN:** How do you design Component APIs and a **Multi-Brand Headless Design System** at a Senior level (e.g., `Select`, `Tabs`, `Dialog` shared across products), covering Compound Components, Controlled vs. Uncontrolled modes, Accessibility primitives, and Design Tokens?

**Trả lời chi tiết:**
- **1. Kiến trúc 3 tầng của Design System hiện đại**:
  - **Tầng 1 — Design Tokens**: biến ngữ nghĩa (CSS Custom Properties: `--bg-surface`, `--text-primary`, `--radius-md`) biên dịch từ một nguồn chuẩn (Style Dictionary / JSON tokens) → hỗ trợ Dark Mode, High Contrast và đổi nhận diện thương hiệu (multi-brand) chỉ bằng đổi bộ CSS tokens mà không chạm logic JS.
  - **Tầng 2 — Headless Primitives (Behavior & Accessibility, 0 CSS cứng)**: xây dựng trên các thư viện chuẩn (Radix UI / Base UI / React Aria) hoặc tự viết state machine quản lý focus trap, roving `tabindex`, đóng bằng `Escape`, click-outside, Portal/layering (`z-index` stacking) và thuộc tính `aria-*`.
  - **Tầng 3 — Styled Semantic Components**: khoác lớp giao diện (Tailwind/CVA) lên Headless Primitives và phơi bày API gọn sạch cho các product team.
- **2. Compound Components thay vì "Prop Explosion"**:
  - Anti-pattern hay gặp: `<Select options={...} showSearch iconLeft={...} headerExtra={...} renderOption={...} footerButton={...} />` — sau 6 tháng có 35 props chồng chéo nhau không ai dám sửa!
  - **Compound Components** (chia sẻ state ngầm qua React Context nội bộ): cho phép người dùng tự do bố cục markup trong khi thư viện vẫn lo trọn bộ state & keyboard accessibility:
    ```tsx
    <Select value={role} onValueChange={setRole}>
      <Select.Trigger placeholder="Chọn vai trò" />
      <Select.Content>
        <Select.Item value="admin">Admin</Select.Item>
        <Select.Item value="editor">Editor</Select.Item>
      </Select.Content>
    </Select>
    ```
- **3. Hỗ trợ đồng thời Controlled & Uncontrolled (`useControllableState`)**:
  - Một component thư viện chuẩn phải dùng được ngay không cần boilerplate (`<Tabs defaultValue="overview">`) **lẫn** cho phép kiểm soát hoàn toàn từ ngoài (`<Tabs value={tab} onValueChange={setTab}>`).
  - Viết một hook `useControllableState({ prop, defaultProp, onChange })` xử lý thống nhất cả hai chế độ (và cảnh báo ở dev mode nếu caller vô tình chuyển từ uncontrolled sang controlled giữa vòng đời).
- **4. Composition, Polymorphism & Tree-Shaking**:
  - Hỗ trợ pattern **`asChild` / `render` prop** (thay vì `as` polymorphic nặng TypeScript) để gộp hành vi/props của primitive vào thẻ `<Link>` của Next.js mà không tạo thêm wrapper DOM thừa.
  - Đánh dấu `"sideEffects": false` trong `package.json`, xuất ESM sạch (tránh barrel file `index.ts` re-export khổng lồ làm hỏng tree-shaking) để app chỉ đóng gói đúng component có dùng.

**Detailed answer (EN):**
- **1. Three-layer modern Design System architecture**:
  - **Layer 1 — Semantic Design Tokens**: CSS custom properties (`--bg-surface`, `--text-primary`, `--space-4`) compiled from a single token source, enabling multi-brand theming and dark mode purely in CSS without duplicating JS logic.
  - **Layer 2 — Headless Primitives**: unstyled behavior + accessibility layers (built on Radix UI, Base UI, or React Aria) owning focus traps, roving `tabindex`, Escape/outside-click dismissal, portal layering, and WAI-ARIA contracts.
  - **Layer 3 — Styled Components**: thin styled wrappers (e.g., Tailwind + CVA) applying tokens and exposing ergonomic product APIs.
- **2. Compound Components over Prop Explosion**:
  - Instead of a monolithic `<Select>` accumulating 35 conflicting boolean/render props, compose subcomponents (`Select`, `Select.Trigger`, `Select.Content`, `Select.Item`) sharing internal Context—yielding flexible layout with guaranteed keyboard/ARIA invariants.
- **3. Dual Controlled & Uncontrolled support (`useControllableState`)**:
  - Support both zero-boilerplate uncontrolled usage (`defaultValue`) and externally synchronized controlled usage (`value` + `onValueChange`) through a shared `useControllableState` hook, warning in development if a consumer switches modes mid-lifecycle.
- **4. Clean Composition & Bundle Hygiene**:
  - Prefer `asChild` / `render` composition over heavy polymorphic `as` prop typing so primitives merge seamlessly with framework links (`next/link`) without extra wrapper nodes.
  - Ship ESM with `"sideEffects": false` and avoid monolithic barrel exports so consumer bundlers tree-shake unused components reliably.

**Follow-up:**

#### fu-1
**VI:** Giải thích cơ chế Focus Management (Focus Trap, Focus Return và Roving Tabindex) khi xây dựng `Dialog` và `Tabs` đạt chuẩn WCAG.
**EN:** Explain Focus Management (`Focus Trap`, `Focus Return`, and `Roving Tabindex`) when building WCAG-compliant `Dialog` and `Tabs` components.

**Trả lời:**
- **Focus Trap (trong `Dialog` / Modal)**: khi modal mở, focus tự động di chuyển vào phần tử tương tác đầu tiên (hoặc tiêu đề modal); bấm `Tab` ở phần tử cuối sẽ vòng về phần tử đầu trong modal (và `Shift+Tab` vòng ngược lại), đồng thời đánh dấu phần nền ngoài bằng thuộc tính HTML chuẩn **`inert`** (hoặc `aria-hidden="true"`) để cả bàn phím lẫn screen reader không thoát ra trang nền.
- **Focus Return (trả focus khi đóng)**: lưu lại tham chiếu `document.activeElement` (nút đã mở modal) trước khi mở; ngay khi đóng bằng `Escape` hoặc nút Close, trả focus đúng về nút kích hoạt ban đầu (hoặc phần tử thay thế hợp lệ nếu nút cũ đã bị xóa khỏi DOM).
- **Roving Tabindex (cho `Tabs`, `Menu`, `Toolbar`)**: trong một nhóm có 6 tab, chỉ duy nhất tab đang active có `tabIndex={0}`, còn 5 tab kia có `tabIndex={-1}`. Nhờ vậy người dùng bấm `Tab` **chỉ mất 1 nhịp** để đi vào/ra cả nhóm tab, và dùng `ArrowLeft`/`ArrowRight`/`Home`/`End` để di chuyển giữa các tab bên trong.

**Answer (EN):**
- **Focus Trap (`Dialog`)**: move focus inside the dialog on open, cycle `Tab`/`Shift+Tab` within its focusable elements, and mark background content `inert` so neither keyboard nor screen-reader cursors escape behind the backdrop.
- **Focus Return**: record the trigger element (`document.activeElement`) on open and restore focus to it on close (with a safe fallback if the trigger was unmounted).
- **Roving Tabindex (`Tabs`, `Menu`, `RadioGroup`)**: assign `tabIndex={0}` to only the active item and `tabIndex={-1}` to siblings so `Tab` enters/exits the widget in one stop while Arrow/`Home`/`End` keys navigate internally.

#### fu-2
**VI:** Khi thiết kế component bọc ngoài thẻ HTML gốc (như `Button` hoặc `Input`), vì sao trong React 19 không còn cần `forwardRef` và cần lưu ý gì khi merge `ref`, `className` và event handlers?
**EN:** When wrapping native HTML elements (`Button`, `Input`), how does React 19 eliminate `forwardRef`, and what must you handle when merging `ref`, `className`, and event handlers?

**Trả lời:**
- **React 19 hỗ trợ truyền `ref` trực tiếp như prop thường**: bạn khai báo `ref?: React.Ref<HTMLButtonElement>` ngay trong props interface mà không cần bọc `forwardRef(...)` rườm rà nữa (giảm boilerplate và gọn TypeScript generics hơn nhiều).
- **Compose/Merge `ref` khi component vừa cần ref nội bộ vừa nhận ref từ ngoài**: nếu component `PopoverTrigger` tự cần đo vị trí bằng `internalRef` mà caller cũng truyền `ref` vào, phải dùng hàm `composeRefs(internalRef, externalRef)` để gán cho cả callback ref lẫn `RefObject` (và hỗ trợ cleanup function trả về từ ref callback trong React 19!).
- **Compose Event Handlers không ghi đè nhau**: nếu primitive gắn `onClick={toggleMenu}` và caller cũng truyền `onClick={trackAnalytics}`, phải dùng helper `composeEventHandlers(userOnClick, internalOnClick)` (tôn trọng `event.defaultPrevented` nếu caller chủ động chặn hành vi mặc định).
- **Merge `className` an toàn**: dùng `tailwind-merge` (`twMerge(clsx(...))`) hoặc biến CSS token để class người dùng truyền vào ghi đè sạch sẽ thay vì xung đột thứ tự định nghĩa CSS.

**Answer (EN):**
- **Ref as a regular prop in React 19**: function components accept `ref` directly in props, retiring `forwardRef` boilerplate and simplifying generic component typing.
- **Composing multiple refs**: when a primitive needs an internal ref (e.g., Floating UI anchor) alongside a user-provided `ref`, merge them via a `composeRefs` helper supporting both ref objects and React 19 ref cleanup callbacks.
- **Composing event handlers**: never overwrite caller handlers—wrap them with `composeEventHandlers(userHandler, internalHandler)` while respecting `event.defaultPrevented`.
- **Predictable class merging**: use `twMerge`/`clsx` (or token overrides) so consumer `className` overrides resolve deterministically regardless of CSS bundle order.

#### fu-3
**VI:** Khi viết Headless UI với CSS lớp phủ (Modal, Dropdown, Tooltip lồng trong nhau), làm sao xử lý bài toán `z-index` stacking context và cắt tràn `overflow: hidden`?
**EN:** When building overlays (Modal, Dropdown, Tooltip nested inside one another), how do you prevent `z-index` wars and `overflow: hidden` clipping bugs?

**Trả lời:**
- **Render ra ngoài bằng Portal hoặc HTML Top Layer (`<dialog>` / Popover API)**: dùng `createPortal` ra `document.body` (hoặc tận dụng **Native Top Layer** của `<dialog>.showModal()` và thuộc tính HTML `popover`) để thoát hoàn toàn khỏi `overflow: hidden`, `transform` hay `isolation: isolate` của container cha (ví dụ dropdown nằm bên trong ô của bảng cuộn ngang).
- **Tránh cuộc chiến `z-index: 999999`**: quy định thang token `z-index` cố định theo tầng (`dropdown: 100`, `sticky: 200`, `modal: 300`, `toast: 400`) hoặc ưu tiên **DOM stacking order trong Top Layer** — phần tử mở sau nằm sau trong Top Layer tự động nổi lên trên phần tử mở trước (ví dụ Select mở bên trong Modal luôn nổi trên Modal mà không cần cộng tay `z-index`).
- **Dismissable Layer Stack (ngăn bấm `Escape` đóng sạch cả 2 lớp)**: duy trì một stack các lớp overlay đang mở để khi có Dropdown mở bên trong Modal và user bấm `Escape`, **chỉ lớp trên cùng (Dropdown) đóng lại**, bấm `Escape` lần 2 mới đóng Modal!

**Answer (EN):**
- **Escape clipping via Portals or the native Top Layer**: render overlays via `createPortal` or browser Top Layer APIs (`<dialog>.showModal()`, Popover API) so ancestor `overflow: hidden` or `transform` stacking contexts never clip dropdowns or tooltips.
- **Stop `z-index` wars**: enforce semantic z-index tokens or rely on native Top Layer insertion order so newly opened nested popovers automatically sit above parent dialogs.
- **Nested dismissable layer stack**: track active overlays in a LIFO stack so pressing `Escape` closes only the topmost layer (e.g., closing a Select menu inside a Dialog before a second `Escape` closes the Dialog).

---

### trend-012
<!-- meta: level=senior; tags=deployment,browser-cache,version-skew,incident -->
**VI:** [Production Incident — rất hay hỏi tại các công ty Product VN & quốc tế] Sau khi deploy bản frontend mới, người dùng liên tục báo lỗi màn hình cũ, vỡ giao diện hoặc crash `ChunkLoadError` / không khớp schema với API mới. Nguyên nhân gốc rễ (Browser Cache & Version Skew) là gì và bạn giải quyết triệt để ra sao?
**EN:** [Production Incident] Right after deploying a new frontend build, users report stale UI, broken layouts, `ChunkLoadError` crashes, or API schema mismatches. What are the root causes (Browser Cache & Version Skew) and how do you eliminate them systematically?

**Trả lời chi tiết:**
- **Hai nguyên nhân gốc rễ cốt lõi**:
  1. **Cấu hình HTTP Caching sai cho HTML entry vs Hashed Assets**: nếu `index.html` (hoặc route HTML) bị cache cứng (`max-age=3600`) trên trình duyệt hoặc CDN, trình duyệt tiếp tục tải HTML bản cũ trỏ tới các file JS/CSS hash cũ (`app.a1b2c3.js`) đã bị xóa mất trên server/CDN sau deploy → văng lỗi 404 / vỡ CSS!
  2. **Version Skew (Lệch phiên bản giữa Tab đang mở lâu và Server mới)**: ngay cả khi cấu hình cache HTML hoàn hảo, một người dùng đã mở tab ứng dụng từ 9h sáng (vẫn đang chạy JS v1 trong RAM). Lúc 10h team deploy v2 (xóa các chunk lazy-load của v1 hoặc đổi hợp đồng Server Action / API). Lúc 10h05 user bấm chuyển sang route lazy-load → trình duyệt gọi `chunk-settings.v1.js` → **404 `ChunkLoadError`**, hoặc gọi Server Action ID cũ không còn tồn tại trên server v2!
- **4 lớp giải pháp triệt để ở tầm Senior**:
  1. **Chiến lược Cache-Control chuẩn mực**:
     - File tĩnh có **content hash trong tên file** (`/assets/app.8f3a1c.js`, `/_next/static/*`): `Cache-Control: public, max-age=31536000, immutable` (cache vĩnh viễn 1 năm, nội dung đổi = tên file đổi).
     - File HTML entry (`index.html`), `manifest.json`, `service-worker.js`: `Cache-Control: no-cache` (hoặc `no-cache, must-revalidate` kèm `ETag` — trình duyệt luôn hỏi lại server xem có bản mới chưa trước khi dùng, 304 cực nhẹ nếu không đổi).
  2. **Giữ lại tài sản bản build cũ (Asset Retention / Skew Protection)**:
     - **KHÔNG xóa ngay file JS/CSS cũ trên S3/CDN khi deploy bản mới!** Giữ ít nhất các bản build trong 24–72 giờ gần nhất (lifecycle policy tự dọn sau 7 ngày) để mọi tab mở từ sáng vẫn lazy-load chunk v1 mượt mà không bao giờ 404.
     - Với SSR/Next.js/Server Actions: bật **Skew Protection** (đính `deploymentId` vào header/query để edge router định tuyến request của client v1 về đúng server deployment v1 trong khoảng cửa sổ chuyển tiếp).
  3. **Tương thích ngược ở tầng API (Expand-and-Contract)**:
     - Backend deploy API v2 phải luôn **tương thích ngược với client v1** trong thời gian chuyển giao (thêm trường mới là optional, giữ trường cũ tới khi client v1 hết lưu lượng rồi mới xóa ở deploy sau).
  4. **Phát hiện phiên bản mới & Phục hồi mượt mà trên Client**:
     - Bắt sự kiện `vite:preloadError` / lỗi `ChunkLoadError` trong `ErrorBoundary` hoặc `window.addEventListener('error')`: tự động reload **tối đa 1 lần** (lưu cờ theo `sessionStorage` + timestamp để tránh vòng lặp reload vô hạn nếu thật sự mất mạng!), hoặc polling nhẹ `/version.json` khi user chuyển route để hiển thị banner êm ái *"Đã có phiên bản mới — Làm mới ngay"* (không ép reload ngang làm mất dữ liệu form user đang gõ dở!).

**Detailed answer (EN):**
- **The two root causes**:
  1. **Misconfigured HTTP caching on HTML vs. hashed assets**: caching `index.html` aggressively causes browsers to request deleted JS/CSS hashes from the previous build.
  2. **Version Skew (long-lived open tabs vs. freshly deployed servers)**: a user who opened the app at 9 AM is still running JS v1 in memory when v2 ships at 10 AM. Navigating to a code-split route tries to fetch a deleted v1 lazy chunk (`ChunkLoadError`), or invokes a Server Action/API contract that v2 changed.
- **Four-layer Senior remediation**:
  1. **Correct `Cache-Control` split**:
     - Content-hashed assets (`app.8f3a1c.js`): `Cache-Control: public, max-age=31536000, immutable`.
     - HTML entrypoints, `service-worker.js`, `version.json`: `Cache-Control: no-cache` with `ETag` so browsers always revalidate before using.
  2. **Retain old build assets & enable Skew Protection**: keep previous static bundles on CDN/S3 for 24–72 hours (auto-expire via lifecycle rules) so active v1 tabs never hit 404 on lazy chunks; for SSR/Server Actions, use Deployment Skew Protection to route v1 client requests to matching v1 server instances during rollout windows.
  3. **Backwards-compatible API evolution (Expand-and-Contract)**: deploy additive server changes first and remove legacy fields only after v1 client traffic drains.
  4. **Graceful client recovery**: catch `ChunkLoadError` / `vite:preloadError` to trigger a guarded single reload (capped via `sessionStorage` to avoid infinite reload loops), or check a lightweight version endpoint on route transitions to show a non-destructive *"New version available — Reload"* banner that preserves unsaved form input.

**Follow-up:**

#### fu-1
**VI:** Nếu ứng dụng có dùng **Service Worker / PWA**, lỗi Service Worker giữ phiên bản cũ mãi không chịu cập nhật thường xuất hiện ra sao và cách cấu hình vòng đời an toàn là gì?
**EN:** When an app uses a **Service Worker / PWA**, how does it end up trapping users on stale builds, and how do you design a safe update lifecycle?

**Trả lời:**
- **Bẫy kinh điển #1 — Cache cứng file `sw.js`**: nếu server/CDN đặt `Cache-Control: max-age=86400` cho `sw.js`, trình duyệt sẽ không tải bản Service Worker mới trong suốt 24 giờ! Bắt buộc phục vụ `sw.js` với `Cache-Control: no-cache` (`max-age=0`).
- **Bẫy kinh điển #2 — Gọi `self.skipWaiting()` + `clients.claim()` mù quáng**: nếu Service Worker v2 lập tức cướp quyền điều khiển giữa lúc tab v1 đang chạy và xóa luôn cache chunk v1, các lazy chunk hoặc asset của tab v1 sẽ vỡ ngay lập tức!
- **Vòng đời cập nhật an toàn chuẩn Production**: để Service Worker v2 vào trạng thái `waiting`, gửi thông báo lên UI hiện toast *"Có bản cập nhật mới — Bấm để tải lại"*; khi user bấm xác nhận, client gửi `postMessage({ type: 'SKIP_WAITING' })` → SW kích hoạt → lắng nghe sự kiện `controllerchange` rồi `window.location.reload()` sạch sẽ (và luôn giữ nút "kill-switch SW" khẩn cấp trên server nếu cần gỡ SW bị lỗi).

**Answer (EN):**
- **Trap #1 — Caching `sw.js`**: serving `sw.js` with long `max-age` locks browsers onto stale workers; always serve `sw.js` with `Cache-Control: no-cache`.
- **Trap #2 — Blind `skipWaiting()` + `clients.claim()`**: forcibly taking over an active v1 tab while deleting v1 cached chunks causes mid-session runtime crashes.
- **Safe update lifecycle**: let the new worker wait in `installed/waiting`, show a *"New version ready — Refresh"* prompt, send `SKIP_WAITING` on user confirmation (or next clean navigation), and reload on `controllerchange`.

#### fu-2
**VI:** Khi gặp sự cố production ngay sau deploy (tỷ lệ lỗi JS tăng vọt gấp 10× trên Sentry), quy trình phản ứng sự cố (Incident Response) theo thứ tự ưu tiên của bạn là gì?
**EN:** When a production deploy triggers a 10× spike in JS errors on Sentry, what is your prioritized incident response workflow?

**Trả lời:**
- **Bước 1 — Cầm máu trước, điều tra sâu sau (Mitigate first, root-cause second)**: nếu xác định lỗi tăng đúng thời điểm phát hành release vN (so sánh timestamp & `release` tag trên Sentry), thực hiện **Rollback ngay lập tức** (hoặc tắt Feature Flag của tính năng mới nếu đã bọc flag) để đưa user về trạng thái ổn định trong 2–5 phút thay vì cố hotfix vội vàng giữa lúc hệ thống đang cháy.
- **Bước 2 — Đánh giá phạm vi ảnh hưởng & truyền thông rõ ràng**: kiểm tra xem lỗi ảnh hưởng toàn bộ user hay chỉ một phân khúc (Safari iOS, một region, một nhóm role), cập nhật ngắn gọn trên kênh incident (*"Đang rollback về bản X, ETA 3 phút, nguyên nhân sơ bộ..."*).
- **Bước 3 — Tái hiện & sửa triệt để sau khi đã ổn định**: đọc stack trace đã giải mã bằng Source Maps + Session Replay, viết **regression test** tái hiện đúng bug trước khi deploy lại qua canary/staging.
- **Bước 4 — Blameless Postmortem**: xác định lỗ hổng quy trình (tại sao CI/E2E/canary không bắt được lỗi này?) và tạo action item cụ thể (thêm contract test, giữ asset cũ, thêm synthetic monitor) để lỗi tương tự không lặp lại.

**Answer (EN):**
- **Step 1 — Mitigate first, debug second**: once error spikes correlate with release `vN`, **roll back immediately** (or kill-switch the feature flag) to restore users in minutes instead of rushing a risky live hotfix.
- **Step 2 — Assess blast radius & communicate**: segment impact (all users vs. iOS Safari vs. specific route) and post crisp status updates on the incident channel.
- **Step 3 — Reproduce with source maps & add a regression test**: inspect symbolicated stack traces and session replays, prove the fix with an automated test, and re-deploy via canary.
- **Step 4 — Blameless postmortem**: ask why CI/canary missed the defect and ship concrete systemic preventions (asset retention, contract checks, alert thresholds).

#### fu-3
**VI:** Làm sao cấu hình **Canary / Progressive Rollout** cho ứng dụng Frontend (SPA hoặc Next.js) để nếu bản mới có lỗi chỉ ảnh hưởng 5% người dùng thay vì 100%?
**EN:** How do you set up **Canary / Progressive Rollout** for a Frontend app (SPA or Next.js) so a faulty release impacts at most 5% of users instead of 100%?

**Trả lời:**
- **Định tuyến nhất quán theo User/Session tại Edge / CDN (Sticky Canary Routing)**: dùng Cloudflare Workers / CloudFront Functions / Edge Middleware gắn một cookie ổn định (ví dụ `release_bucket=canary` cho 5% user, `stable` cho 95%) để cùng một user luôn nhận nhất quán HTML + JS + SSR từ **cùng một phiên bản** suốt phiên (tuyệt đối không random theo từng HTTP request vì sẽ gây Version Skew vỡ toàn bộ!).
- **Tách Feature Rollout khỏi Code Deploy bằng Feature Flags**: đẩy code lên production ở trạng thái tắt (dark launch), bật dần theo vòng tròn: nhân viên nội bộ → 5% → 25% → 100%, giúp tắt khẩn cấp trong 1 giây mà không cần build/deploy lại.
- **Tự động dừng/rollback theo Guardrail Metrics**: gắn tag `release_channel=canary` vào Sentry & RUM; so sánh tỷ lệ JS error, failed network requests, INP/LCP và tỷ lệ chuyển đổi (checkout/login) giữa nhóm 5% canary và 95% stable trong 30–60 phút trước khi mở rộng lên 100%.

**Answer (EN):**
- **Sticky edge bucketing**: assign users to `canary` (5%) or `stable` (95%) via a persistent cookie at the CDN/Edge layer so every HTML, asset, and SSR request within a session hits the **same** version (never randomize per request, which induces instant version skew).
- **Decouple deployment from release via Feature Flags**: ship code dark and ramp progressively (internal dogfood → 5% → 25% → 100%) with sub-second kill switches.
- **Automated metric gates**: tag Sentry and RUM telemetry with `canary` vs. `stable` and verify JS error rates, core conversion funnels, and Web Vitals stay flat before promoting to 100%.

---

### trend-013
<!-- meta: level=senior; tags=realtime,websockets,sse,offline-first -->
**VI:** Thiết kế kiến trúc **Real-time & Offline-First** cho ứng dụng cộng tác / Chat hiện đại: chọn **WebSockets, SSE hay Polling**, xử lý mất kết nối & thứ tự tin nhắn, hàng đợi offline bằng IndexedDB, và giải quyết xung đột đồng bộ dữ liệu như thế nào?
**EN:** Design a **Real-time & Offline-First** architecture for a modern chat or collaborative web app: choose between **WebSockets, SSE, and Polling**, handle reconnects and message ordering, build an IndexedDB offline queue, and resolve sync conflicts.

**Trả lời chi tiết:**
- **1. Chọn Transport đúng nhu cầu (không mặc định cái gì cũng WebSocket)**:
  - **Short/Long Polling**: phù hợp thông báo ít biến động (30s–60s một lần), đơn giản, không giữ kết nối bền vững, tận dụng tốt HTTP cache.
  - **Server-Sent Events (SSE)**: tối ưu khi dữ liệu chảy chủ yếu **1 chiều Server → Client** (notification feed, bảng giá chứng khoán, streaming LLM/agent, trạng thái tiến độ) — chạy trên HTTP/2 chuẩn (ghép nhiều luồng trên 1 TCP connection), tự reconnect kèm `Last-Event-ID`, đi xuyên firewall/proxy doanh nghiệp dễ dàng.
  - **WebSockets**: cần thiết khi giao tiếp **2 chiều tần suất cao độ trễ thấp** (chat tốc độ cao, typing indicator, presence, multiplayer cursor, whiteboard/collaborative editor).
- **2. Độ tin cậy kết nối (Reconnect, Heartbeat & Chống Thundering Herd)**:
  - **Application-level Heartbeat (`ping`/`pong` mỗi 15–30s)**: TCP đóng bất thường (mất sóng 4G, đổi Wi-Fi) thường tạo **half-open socket** khiến client tưởng vẫn đang online — heartbeat giúp phát hiện đứt kết nối trong vài giây.
  - **Exponential Backoff + Full Jitter**: khi server vừa khởi động lại, nếu 100.000 client đồng loạt reconnect ở giây thứ 1, giây thứ 2 sẽ đánh sập lại server (*Thundering Herd*) — bắt buộc cộng độ trễ ngẫu nhiên (`jitter`) và tạm dừng reconnect khi `document.visibilityState === 'hidden'` hoặc `navigator.onLine === false`, rồi nối lại ngay khi có sự kiện `online`.
- **3. Thứ tự tin nhắn, Chống trùng & Đồng bộ bù khi mất sóng (Gap Recovery)**:
  - **Không tin đồng hồ máy Client (`Date.now()` hay bị lệch!)**: server cấp **số thứ tự đơn điệu (`seq` / `cursor` / ULID)** theo từng phòng/kênh.
  - **Client-generated `clientMessageId` (UUID)**: hiển thị tin nhắn optimistic ngay lập tức ở trạng thái `sending`; khi server xác nhận (`ack`) sẽ ánh xạ `clientMessageId → serverId + seq` và loại trùng tuyệt đối nếu mạng lag gây gửi lại 2 lần.
  - **Delta Sync sau khi Reconnect**: client luôn nhớ `lastAckedSeq` của từng kênh; vừa reconnect thành công, gọi `GET /channels/:id/messages?after_seq=lastAckedSeq` để kéo bù toàn bộ tin bị lỡ trong lúc rớt mạng thay vì tải lại cả phòng chat (đệm các sự kiện WebSocket mới đến trong lúc đang sync rồi merge theo `seq`).
- **4. Offline-First & Đồng bộ xung đột (Conflict Resolution)**:
  - Lưu trữ cục bộ vào **IndexedDB** (qua Dexie / SQLite WASM / ElectricSQL / Zero) gồm 2 bảng chính: **Local Read Cache** (để mở app không có mạng vẫn đọc mượt) và **Persistent Outbox Queue** (hàng đợi các mutation chưa gửi được, tự xả tuần tự khi có mạng lại).
  - **Giải quyết xung đột theo loại dữ liệu**:
    - Dữ liệu dạng bản ghi độc lập (profile, status): **Last-Write-Wins (LWW)** theo server timestamp hoặc **Optimistic Concurrency (`version`/`ETag`)** báo xung đột cho user chọn khi 2 người sửa cùng 1 trường.
    - Văn bản / bảng trắng cộng tác nhiều người gõ đồng thời: dùng **CRDT** (Yjs, Automerge — tự hội tụ mạnh mẽ kể cả khi sửa offline dài ngày không cần server trung tâm điều phối) hoặc **OT (Operational Transformation)** (kiểu Google Docs — yêu cầu server điều phối trung tâm).

**Detailed answer (EN):**
- **1. Transport selection**:
  - **Polling**: best for low-frequency status checks; stateless and proxy-friendly.
  - **SSE**: default for **server-to-client push** (live feeds, stock tickers, LLM streaming)—runs over standard HTTP/2, supports `Last-Event-ID` resumption, and traverses corporate proxies effortlessly.
  - **WebSockets**: warranted for **high-frequency bidirectional interactivity** (chat, presence, typing indicators, multiplayer cursors, live collaboration).
- **2. Resilient connection lifecycle**:
  - Use application-level **heartbeats (`ping`/`pong`)** to detect silent half-open TCP drops quickly.
  - Reconnect with **Exponential Backoff + Full Jitter** so a server restart doesn't trigger a 100k-client **thundering herd**, pausing when offline and reconnecting immediately on browser `online` events.
- **3. Ordering, deduplication & gap recovery**:
  - Never trust client wall clocks for ordering—rely on **server-assigned monotonic sequence IDs (`seq`)** per channel.
  - Pair optimistic messages with a `clientMessageId` UUID for idempotent retries and seamless UI reconciliation upon server `ack`.
  - On reconnect, run a **delta catch-up** (`after_seq=lastAckedSeq`) while buffering incoming live socket frames, then merge and deduplicate cleanly by `seq`.
- **4. Offline storage & conflict resolution**:
  - Persist both a **local read store** and a **durable Outbox mutation queue** in **IndexedDB** so the app works instantaneously offline and drains mutations in order upon reconnect.
  - Match conflict strategy to data shape: **LWW** or **optimistic versioning (`If-Match` / `version`)** for form records, and **CRDTs** (Yjs/Automerge, ideal for offline collaborative editing) or **OT** for concurrent rich-text/canvas collaboration.

**Follow-up:**

#### fu-1
**VI:** Nếu người dùng mở cùng lúc 5 tab trình duyệt của ứng dụng Chat, làm sao tránh mở 5 kết nối WebSocket trùng lặp gây tốn gấp 5 lần tài nguyên server và đồng bộ state giữa các tab?
**EN:** If a user opens 5 browser tabs of your chat app simultaneously, how do you avoid opening 5 redundant WebSocket connections and keep state synchronized across tabs?

**Trả lời:**
- **Giải pháp chuẩn — Leader Election kết hợp `BroadcastChannel` (hoặc `SharedWorker`)**:
  - **`SharedWorker`** (Chrome/Firefox/Safari hiện đại): giữ đúng **1 kết nối WebSocket duy nhất** dùng chung cho cả 5 tab và phát tin nhắn nhận được xuống từng tab qua `MessagePort`.
  - **Fallback bằng Web Locks API (`navigator.locks`) + `BroadcastChannel`** (hoạt động cực ổn định kể cả trên trình duyệt di động chưa hỗ trợ `SharedWorker`): các tab bầu ra đúng 1 **Leader Tab** giữ lock độc quyền để mở WebSocket; mọi sự kiện nhận về (hoặc lệnh gửi từ tab phụ) được chuyển tiếp qua `BroadcastChannel` tức thời (~1ms). Nếu Leader Tab bị đóng, trình duyệt tự động giải phóng Web Lock và một tab khác lập tức kế nhiệm mở WebSocket ngay không gián đoạn!
- **Đồng bộ cả IndexedDB & Auth Logout**: kết hợp `BroadcastChannel` để khi user bấm đăng xuất hoặc đánh dấu "Đã đọc" ở Tab 1, cả 4 tab còn lại lập tức cập nhật badge và khóa phiên.

**Answer (EN):**
- **Single-socket multiplexing via `SharedWorker` or Leader Election**:
  - **`SharedWorker`** holds one shared WebSocket across all tabs and fans frames out over `MessagePort`.
  - **Portable fallback — Web Locks API (`navigator.locks`) + `BroadcastChannel`**: tabs compete for an exclusive lock; the sole **Leader Tab** owns the WebSocket and relays messages across tabs via `BroadcastChannel`. If the Leader closes, the browser releases the lock automatically and a follower tab promotes itself seamlessly.
- **Cross-tab state hygiene**: reuse `BroadcastChannel` to synchronize unread badges, active read cursors, and instant multi-tab logout.

#### fu-2
**VI:** Khi scale hệ thống WebSocket lên nhiều server Node.js phía sau Load Balancer, kiến trúc backend cần thiết kế thế nào để User A ở Server 1 nhắn tin tới được User B ở Server 2?
**EN:** When scaling WebSockets horizontally across multiple Node.js instances behind a load balancer, how do messages from User A on Server 1 reach User B on Server 2?

**Trả lời:**
- **Phân tán trạng thái kết nối bằng Message Broker (Redis Pub/Sub / Redis Streams / NATS)**: mỗi server Node.js giữ một map local `channelId → Set<WebSocket>` cho các user đang nối trực tiếp vào chính nó; khi nhận tin mới cho `channel_42`, server lưu bền vững vào DB trước rồi **publish** sự kiện lên broker theo topic `channel:42` → chỉ các server nào đang có subscriber thuộc `channel_42` mới nhận và đẩy xuống socket tương ứng.
- **Lưu ý về Sticky Sessions khi dùng Socket.IO**: handshake ban đầu có thể đi qua HTTP long-polling trước khi upgrade lên WebSocket nên Load Balancer cần bật **sticky session** (dựa trên cookie/header) để handshake không nhảy sang node khác; với WebSocket thuần (`ws`), chỉ cần Load Balancer hỗ trợ HTTP `Upgrade` và cấu hình idle timeout lớn hơn chu kỳ heartbeat.
- **Presence (Online/Offline) ở quy mô lớn**: lưu trạng thái online trong Redis kèm TTL ngắn (ví dụ `SET presence:userId 1 EX 45`, gia hạn mỗi lần nhận heartbeat 20s) để khi một server đột ngột crash không kịp gửi sự kiện disconnect, trạng thái user tự hết hạn sạch sẽ mà không bị "online ma" mãi mãi.

**Answer (EN):**
- **Backplane fan-out via Redis Pub/Sub / Streams / NATS**: each Node.js node tracks local `channelId → Set<WebSocket>` connections; after persisting a message to the DB, it publishes to `channel:<id>` on the broker so every instance hosting channel members forwards the frame.
- **Load balancer settings**: enable sticky sessions if using Socket.IO's HTTP-to-WS upgrade path, and set proxy idle timeouts safely above your application heartbeat interval.
- **Crash-safe presence**: store presence keys in Redis with short TTLs (e.g., 45s refreshed on every 20s heartbeat) so sudden node crashes never leave phantom "online" users behind.

#### fu-3
**VI:** Giữa **CRDT (như Yjs)** và **OT (Operational Transformation)** cho một trình soạn thảo cộng tác nhiều người dùng, đánh đổi thực tế khi chọn là gì?
**EN:** Between **CRDTs (e.g., Yjs)** and **Operational Transformation (OT)** for a collaborative editor, what are the real-world engineering trade-offs?

**Trả lời:**
- **OT (Operational Transformation)**: cần một **server trung tâm** sắp xếp thứ tự và biến đổi các phép toán đồng thời — ưu điểm là cấu trúc dữ liệu nhẹ, lịch sử ít phình bộ nhớ, rất tốt cho văn bản thuần lớn (Google Docs), nhưng viết đúng thuật toán OT cực khó và hỗ trợ sửa offline phức tạp kéo dài kém hơn.
- **CRDT (Yjs / Automerge)**: thiết kế toán học đảm bảo mọi bản sao sửa độc lập (kể cả offline cả ngày hay peer-to-peer) khi hợp nhất theo bất kỳ thứ tự nào đều **tự động hội tụ về đúng 1 trạng thái duy nhất** — tích hợp sẵn hệ sinh thái phong phú với TipTap/ProseMirror/CodeMirror/Lexical nên là lựa chọn mặc định cho phần lớn sản phẩm web hiện đại (Linear, Figma-inspired tools, Notion-like editors).
- **Nhược điểm cần quản lý ở CRDT**: **Metadata Tombstones** (khi xóa ký tự, CRDT vẫn phải giữ dấu vết ID để đồng bộ nên tài liệu sửa hàng triệu lần sẽ phình kích thước) → cần chiến lược snapshot/garbage collection định kỳ (Yjs hỗ trợ nén nhị phân rất tốt và compaction snapshot trên server) và giới hạn phân quyền chặt trước khi chấp nhận update binary từ client!

**Answer (EN):**
- **OT**: relies on a central server to order and transform concurrent edits—compact metadata footprint, but notoriously difficult to implement bug-free and weaker for extended offline editing.
- **CRDTs (Yjs / Automerge)**: mathematically guaranteed to converge regardless of network delivery order or long offline sessions, with battle-tested bindings for ProseMirror/TipTap/CodeMirror—making CRDTs the practical default for modern web collaborative apps.
- **Operational trade-offs of CRDTs**: deleted characters leave metadata **tombstones** that grow document size over heavy editing; mitigate with binary encoding, periodic server-side snapshots/compaction, and strict server-side authorization checks on incoming update frames.

---

### trend-014
<!-- meta: level=senior; tags=security,frontend,csp,xss,csrf,supply-chain -->
**VI:** Thiết kế chiến lược **Bảo mật Frontend hiện đại** cho ứng dụng SaaS/Fintech: lưu token an toàn (BFF + `HttpOnly` Cookie vs `localStorage`), cấu hình **Content Security Policy (CSP)** chặt với `nonce`, phòng chống **XSS / CSRF / Clickjacking** và giảm thiểu rủi ro **npm Supply-Chain / Third-party scripts**.
**EN:** Design a **Modern Frontend Security** strategy for a SaaS/Fintech web app: secure token storage (BFF + `HttpOnly` cookies vs. `localStorage`), strict **Content Security Policy (CSP)** with nonces, preventing **XSS / CSRF / Clickjacking**, and mitigating **npm Supply-Chain & third-party script** risks.

**Trả lời chi tiết:**
- **1. Lưu trữ Auth Token — Tuyệt đối KHÔNG lưu JWT/Refresh Token trong `localStorage`**:
  - Mọi dữ liệu trong `localStorage`/`sessionStorage` đều đọc được bằng 1 dòng JS — chỉ cần 1 lỗ hổng XSS nhỏ (hoặc 1 gói npm/script quảng cáo bị chiếm quyền) là kẻ tấn công lấy sạch token dài hạn của toàn bộ người dùng và đem sang máy khác sử dụng vô thời hạn!
  - **Mô hình chuẩn Production (BFF — Backend-for-Frontend + `HttpOnly` Cookie)**:
    - Trình duyệt chỉ giữ một **Session Cookie** gắn đầy đủ cờ **`HttpOnly; Secure; SameSite=Lax` (hoặc `Strict`)** + prefix `__Host-` (khóa chặt domain, HTTPS và `Path=/`). JavaScript trên trình duyệt **không bao giờ chạm được vào token**.
    - Tầng BFF (Next.js server / Node gateway) giữ OAuth Access/Refresh Token ở server (mã hóa trong Redis/DB), tự làm mới token và gắn header `Authorization: Bearer ...` khi gọi microservices phía sau.
- **2. Content Security Policy (CSP) hiện đại dùng `nonce` + `strict-dynamic`**:
  - CSP kiểu cũ dùng danh sách domain whitelist (`script-src 'self' https://cdn.example.com`) dễ bị vượt qua qua JSONP/open redirect và không chặn được inline script nếu buộc phải thêm `'unsafe-inline'`.
  - **Strict CSP chuẩn 2026**: sinh một **`nonce` ngẫu nhiên mật mã mới cho MỖI HTTP response** ở server/middleware, gắn vào thẻ `<script nonce="...">` hợp lệ và trả header:
    ```http
    Content-Security-Policy:
      default-src 'self';
      script-src 'nonce-<random-per-request>' 'strict-dynamic';
      object-src 'none';
      base-uri 'none';
      frame-ancestors 'none';
      upgrade-insecure-requests;
    ```
  - `'strict-dynamic'` cho phép các script được ký đúng `nonce` nạp thêm chunk con động (phù hợp Webpack/Next.js) trong khi **chặn đứng 100% mọi thẻ `<script>` hoặc inline event bị tiêm bởi XSS**; triển khai trước bằng `Content-Security-Policy-Report-Only` để gom báo cáo vi phạm mà không làm vỡ production!
- **3. Phòng chống XSS, CSRF & Clickjacking đồng bộ**:
  - **XSS**: tận dụng auto-escaping của React, **cấm `dangerouslySetInnerHTML`** trừ khi bắt buộc và phải đi qua **DOMPurify** ở cấu hình chặt (hoặc Trusted Types API); luôn kiểm tra protocol URL người dùng nhập (`new URL(href)` chỉ cho phép `https:`/`http:`, chặn `javascript:`).
  - **CSRF**: `SameSite=Lax` chặn phần lớn CSRF qua form/img cross-site, kết hợp kiểm tra header `Origin`/`Sec-Fetch-Site` trên mọi request thay đổi trạng thái (`POST`/`PUT`/`DELETE`) hoặc token CSRF (Synchronizer/Double-Submit) cho các trường hợp cần `SameSite=None`.
  - **Clickjacking**: đặt `frame-ancestors 'none'` trong CSP (chuẩn hiện đại thay thế `X-Frame-Options: DENY`).
- **4. Bảo vệ chuỗi cung ứng (npm Supply-Chain) & Third-Party Scripts**:
  - **Lockfile bất biến + tối thiểu quyền CI**: luôn cài bằng `pnpm install --frozen-lockfile`, khóa phiên bản chính xác, tắt lifecycle scripts không cần thiết (`ignore-scripts=true` / `onlyBuiltDependencies`), bật Dependabot/Renovate + Socket.dev / `pnpm audit` phát hiện sớm gói độc hại hoặc typosquatting.
  - **Cô lập Third-party Scripts**: gắn **Subresource Integrity (`integrity="sha384-..."` + `crossorigin`)** cho script tĩnh từ CDN; cô lập widget không thiết yếu (chat/analytics/payment) trong iframe sandbox hoặc tách hẳn khỏi trang nhạy cảm (như trang nhập thẻ thanh toán/đổi mật khẩu).

**Detailed answer (EN):**
- **1. Token storage — never store long-lived tokens in `localStorage`**:
  - Any XSS bug or compromised dependency can read `localStorage` in one line and exfiltrate bearer tokens permanently.
  - **Production standard (BFF + `HttpOnly` Cookie)**: keep OAuth access/refresh tokens exclusively server-side inside a Backend-for-Frontend, issuing only a `__Host-` prefixed session cookie with **`HttpOnly; Secure; SameSite=Lax`** so browser JavaScript never touches credentials.
- **2. Strict CSP with per-request `nonce` + `'strict-dynamic'`**:
  - Generate a fresh cryptographic `nonce` on every SSR response, attach it to legitimate script tags, and emit `script-src 'nonce-...' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none';`.
  - Roll out safely using `Content-Security-Policy-Report-Only` first to catch legitimate asset violations before switching to enforcement.
- **3. Layered XSS, CSRF & Clickjacking defenses**:
  - **XSS**: rely on React escaping, sanitize any unavoidable HTML with DOMPurify (or enforce **Trusted Types**), and allowlist only `https:`/`http:` URL schemes to block `javascript:` links.
  - **CSRF**: combine `SameSite=Lax` cookies with `Origin` / `Sec-Fetch-Site` verification (and explicit CSRF tokens when cross-site cookies are required).
  - **Clickjacking**: enforce CSP `frame-ancestors 'none'` (or an explicit allowlist).
- **4. Supply-chain & third-party script hygiene**:
  - Use `--frozen-lockfile`, disable untrusted postinstall scripts (`ignore-scripts`), scan dependencies with Socket/SCA tools, apply **Subresource Integrity (SRI)** hashes on static CDN scripts, and keep third-party marketing/chat tags off sensitive auth/payment routes.

**Follow-up:**

#### fu-1
**VI:** Nếu trang Next.js cần dùng **Static Generation / PPR / CDN caching** thì việc dùng CSP `nonce` (vốn bắt buộc tạo mới ở MỖI request) gặp xung đột gì và cách dung hòa ra sao?
**EN:** If a Next.js site relies on **Static Generation / PPR / CDN caching**, what conflict arises with per-request CSP `nonce`s, and how do you reconcile it?

**Trả lời:**
- **Xung đột cốt lõi**: `nonce` bắt buộc phải **duy nhất trên từng HTTP request** (nếu HTML chứa `nonce="abc123"` bị CDN cache và phục vụ cho 10.000 người dùng giống nhau thì kẻ tấn công chỉ cần đọc `nonce` đó là vượt qua CSP hoàn toàn!). Vì vậy bật `nonce` ở middleware buộc trang phải chuyển sang **Dynamic Rendering** — làm mất lợi thế Full Route Cache / Static Shell ở CDN.
- **Giải pháp dung hòa theo loại trang**:
  - **Trang nhạy cảm cần đăng nhập (Dashboard, Billing, Admin, Checkout)**: vốn đã là Dynamic SSR theo session → dùng **Strict CSP với `nonce` sinh mỗi request** là lựa chọn hoàn hảo.
  - **Trang Marketing / Blog / Catalog công khai cần CDN Static tốc độ cao**: dùng **Hash-based CSP** (`'sha256-...'` cho từng inline script tĩnh, tính sẵn lúc build) kết hợp `strict-dynamic`, hoặc thực hiện **Edge Nonce Rewriting** nhẹ tại Cloudflare Worker / Edge proxy (đọc HTML tĩnh từ cache và thay placeholder nonce duy nhất ngay tại edge trước khi trả về client).

**Answer (EN):**
- **The core conflict**: a CSP `nonce` must be unique per HTTP response—caching an HTML page containing a static nonce on a CDN lets attackers read and reuse it, breaking the entire defense. Generating per-request nonces forces dynamic rendering, forfeiting static CDN HTML caching.
- **Hybrid reconciliation**:
  - **Authenticated app routes (Dashboard, Checkout, Settings)**: already dynamic per user—enforce **per-request nonce Strict CSP**.
  - **Public static/PPR marketing & catalog routes**: use **build-time SHA-256 script hashes** (`'sha256-...'`) with `'strict-dynamic'`, or perform lightweight **edge nonce rewriting** at the CDN worker layer on top of cached HTML.

#### fu-2
**VI:** Vì sao kể cả khi đã đặt cookie `HttpOnly`, ứng dụng vẫn cần phòng chống XSS quyết liệt? Kẻ tấn công làm được gì nếu có XSS trong mô hình `HttpOnly` cookie?
**EN:** Even when session tokens are safely stored in `HttpOnly` cookies, why is XSS still catastrophic—what can an attacker do with XSS under `HttpOnly` cookies?

**Trả lời:**
- **`HttpOnly` chỉ chặn việc đánh cắp chuỗi token mang đi nơi khác, KHÔNG chặn kẻ tấn công hành động "thay mặt" nạn nhân ngay trong tab đó!**
- Khi có XSS chạy trong origin của app, script độc hại có thể gọi `fetch('/api/transfer', { method: 'POST', credentials: 'include', body: ... })` — **trình duyệt tự động đính kèm `HttpOnly` cookie hợp lệ** gửi lên server thực hiện chuyển tiền, đổi email khôi phục, tạo API key mới hoặc đọc sạch toàn bộ dữ liệu nhạy cảm trả về từ API!
- Ngoài ra XSS còn đọc được phím gõ (keylogger lấy mật khẩu lúc nhập lại), giả mạo giao diện lừa nhập mã OTP/2FA, và thay đổi DOM hiển thị sai thông tin tài khoản.
- **Kết luận Senior**: `HttpOnly` cookie + BFF **giảm mạnh thời gian & phạm vi khai thác** (kẻ tấn công không giữ được token sống mãi sau khi nạn nhân đóng tab), nhưng bắt buộc phải kết hợp **Strict CSP + React/DOMPurify + Re-authentication / Step-up MFA** cho các thao tác chí mạng (đổi mật khẩu, rút tiền, cấp quyền admin).

**Answer (EN):**
- **`HttpOnly` stops token exfiltration, NOT in-session account takeover**: malicious JS running in the page's origin can freely call authenticated endpoints (`fetch('/api/transfer', { credentials: 'include' })`) and the browser automatically attaches the valid `HttpOnly` cookie.
- **Additional XSS capabilities**: reading API responses containing private data, capturing keystrokes/passwords, spoofing UI prompts to phish 2FA codes, or registering a persistent malicious Service Worker.
- **Defense-in-depth**: pair `HttpOnly` BFF sessions with **Strict CSP**, strict input/output sanitization, and **step-up re-authentication / WebAuthn MFA** for high-stakes actions (password change, payouts, role elevation).

#### fu-3
**VI:** Trusted Types API là gì và vì sao các tập đoàn lớn (Google, Microsoft) dùng nó để triệt tiêu DOM-based XSS ở quy mô hàng trăm kỹ sư?
**EN:** What is the Trusted Types API, and why do large engineering orgs (Google, Microsoft) adopt it to eliminate DOM-based XSS at scale?

**Trả lời:**
- **Bản chất bài toán**: trong một codebase lớn có hàng trăm dev và hàng chục thư viện, việc review bằng mắt người để không ai bao giờ viết `el.innerHTML = str`, `document.write(str)` hay `script.src = url` là gần như bất khả thi.
- **Cơ chế của Trusted Types (`require-trusted-types-for 'script'` trong CSP)**: trình duyệt **khóa cứng hơn 60 DOM injection sinks nguy hiểm** (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `script.src`, `eval`) — bất kỳ đoạn code nào gán một `string` thô vào các sink này sẽ bị trình duyệt **ném TypeError ngay lập tức**.
- **Chỉ cho phép đi qua Policy đã kiểm duyệt**: dev bắt buộc phải đi qua một số ít hàm factory tập trung (`trustedTypes.createPolicy('sanitized-html', { createHTML: (s) => DOMPurify.sanitize(s) })`) trả về object `TrustedHTML` — nhờ đó đội ngũ bảo mật chỉ cần **audit duy nhất 2–3 file định nghĩa policy** thay vì audit hàng triệu dòng code toàn công ty!

**Answer (EN):**
- **The scaling problem**: manual code review cannot reliably catch every unsafe assignment to dangerous DOM sinks (`innerHTML`, `insertAdjacentHTML`, `script.src`) across hundreds of engineers and third-party packages.
- **How Trusted Types works**: enabling `require-trusted-types-for 'script'` in CSP locks down ~60 DOM XSS sinks so assigning a plain `string` throws a runtime `TypeError`.
- **Centralized security auditability**: only typed `TrustedHTML`/`TrustedScriptURL` objects produced by a handful of vetted policies (e.g., wrapping `DOMPurify.sanitize`) are accepted—shrinking security review from millions of lines of app code down to 2–3 policy files.

---

### trend-015
<!-- meta: level=senior; tags=observability,rum,performance,monitoring -->
**VI:** Tại sao một trang web đạt **Lighthouse 100 điểm** vẫn có thể đem lại trải nghiệm thực tế rất tệ? Thiết kế kiến trúc **Frontend Observability & Real User Monitoring (RUM)** chuẩn Production (Core Web Vitals, Error Tracking + Source Maps, Session Replay, Sampling & Performance Budgets).
**EN:** Why can a site scoring **100 on Lighthouse** still deliver a terrible real-world user experience? Design a production **Frontend Observability & Real User Monitoring (RUM)** pipeline (Core Web Vitals, Error Tracking + Source Maps, Session Replay, Sampling & Performance Budgets).

**Trả lời chi tiết:**
- **Tại sao Lighthouse 100 là một cái bẫy ảo giác nếu chỉ nhìn mỗi nó**:
  1. Lighthouse chạy trong môi trường giả lập đơn lẻ (1 trang trống cache, không đăng nhập, không có dữ liệu thật phức tạp, CPU giả lập cố định), bỏ qua hoàn toàn **các tương tác sau tải trang (INP thật)** như lọc bảng 5.000 dòng, mở modal, gõ tìm kiếm hay chuyển route SPA.
  2. Không phản ánh sự phân mảnh thiết bị thật (Android giá rẻ RAM 3GB, mạng 4G chập chờn giờ cao điểm, CDN biên bị miss cache ở thị trường VN/SEA, browser extension của người dùng).
- **Kiến trúc Frontend Observability & RUM gồm 4 trụ cột**:
  1. **Real User Performance (Web Vitals + Custom Business Spans)**:
     - Dùng `web-vitals/attribution` thu thập **LCP, INP, CLS, TTFB** phân đoạn theo **route template** (`/products/[id]`, không để raw URL có ID gây nổ cardinality!), **device class** (Mobile/Desktop), **network type**, **country** và **release SHA** — luôn theo dõi **p75 và p95** (tuyệt đối không dùng trung bình cộng `average` vì bị che mờ bởi ngoại lệ).
     - Gắn **Custom Marks/Measures** cho hành trình kinh doanh quan trọng (ví dụ `time-to-interactive-dashboard`, `checkout-submit-latency`, `ai-stream-ttft`).
  2. **Error Tracking & Secure Source Maps trong CI/CD**:
     - Bắt toàn diện `window.onerror`, `unhandledrejection`, React `ErrorBoundary` và `onRecoverableError`.
     - **Bảo mật Source Maps**: tuyệt đối **KHÔNG deploy file `.map` công khai lên CDN/server** (lộ toàn bộ source code gốc!). Trong CI/CD sau bước build, upload source map trực tiếp lên Sentry/Datadog kèm đúng `release` SHA rồi **xóa file `.map` khỏi bundle deploy**.
  3. **Gửi Telemetry không ảnh hưởng hiệu năng & Quyền riêng tư (PII)**:
     - Gom lô (batch) sự kiện và gửi bất đồng bộ bằng **`navigator.sendBeacon()`** (hoặc `fetch(..., { keepalive: true })`) tại sự kiện **`visibilitychange` (`hidden`)** — KHÔNG dùng `unload` (bị deprecate và phá hỏng **bfcache** của trình duyệt!).
     - Áp dụng **Sampling thông minh**: thu 100% lỗi nghiêm trọng & phiên có crash, nhưng chỉ sample 10–20% performance traces / Session Replay bình thường để kiểm soát hóa đơn observability.
     - **Privacy-by-default cho Session Replay**: bật mask toàn bộ text input, số thẻ, email, số dư tài khoản (`data-private` / mask-all-by-default) ngay tại client trước khi rời trình duyệt.
  4. **Performance Budgets & Alerting chủ động (Shift-Left)**:
     - Chặn regression ngay trên PR: kiểm tra **Bundle Size Budget** (ví dụ cảnh báo/fail CI nếu initial JS của một route tăng > +10KB gzipped) và chạy Lighthouse CI trên luồng trọng yếu.
     - Thiết lập **SLO Alerts** dựa trên xu hướng p75 RUM + lỗi tăng đột biến theo release mới để phát hiện regression trước khi khách hàng phàn nàn.

**Detailed answer (EN):**
- **Why Lighthouse 100 is deceptive**:
  - Lab runs test an unauthenticated cold page load with fixed throttling, missing authenticated data volume, post-load interactions (**real INP**), low-end mobile devices, flaky networks, regional CDN misses, and real-world browser extensions.
- **Four-pillar Production Frontend Observability & RUM architecture**:
  1. **Segmented Field Performance**: collect `web-vitals/attribution` (**LCP, INP, CLS, TTFB**) grouped by normalized **route templates** (`/products/[id]`, avoiding high-cardinality raw IDs), device tier, geography, and `release` SHA—evaluated at **p75/p95** (never averages), alongside custom business timings (`checkout-latency`, `stream-ttft`).
  2. **Error Tracking with Private Source Maps**: capture global errors, unhandled rejections, and React Error Boundaries; upload source maps directly to Sentry/Datadog in CI keyed by release SHA, then **delete `.map` files before deploying** so source code is never publicly exposed.
  3. **Zero-Impact Transport, Sampling & Privacy**: batch beacons and flush on **`visibilitychange` (`hidden`)** via **`navigator.sendBeacon`** / `fetch(..., { keepalive: true })` (never `unload`, which breaks browser **bfcache**). Capture 100% of errors, sample 10–20% of normal traces/replays, and enforce client-side PII masking-by-default in Session Replay.
  4. **Shift-Left Performance Budgets & Release Alerts**: enforce per-route gzipped JS bundle budgets on every PR and alert on p75 Web Vitals or error-rate regressions segmented by release.

**Follow-up:**

#### fu-1
**VI:** Tại sao gắn listener cho sự kiện `unload` (và đôi khi `beforeunload`) để gửi analytics/RUM lại là một lỗi hiệu năng nghiêm trọng trên trình duyệt hiện đại?
**EN:** Why is attaching an `unload` (or unnecessary `beforeunload`) listener to flush analytics/RUM beacons a serious performance anti-pattern in modern browsers?

**Trả lời:**
- **Phá hỏng Back/Forward Cache (`bfcache`)**: trình duyệt hiện đại lưu nguyên snapshot JS/DOM của trang trong RAM để khi user bấm nút Back/Forward trang hiện ra tức thì trong ~0ms (giảm LCP gần về 0). Việc gắn sự kiện `unload` khiến nhiều trình duyệt **từ chối đưa trang vào bfcache**!
- **Không đáng tin cậy trên Mobile**: trên iOS Safari và Android Chrome, khi user vuốt chuyển sang app khác rồi hệ điều hành thu hồi tab ở nền, sự kiện `unload` **hầu như không bao giờ được bắn ra**, làm mất sạch dữ liệu phiên mobile quan trọng nhất.
- **Giải pháp chuẩn hiện đại**: luôn lắng nghe **`visibilitychange`** (khi `document.visibilityState === 'hidden'`) kết hợp `pagehide` làm dự phòng, và truyền payload bằng `navigator.sendBeacon()` hoặc `fetch(..., { keepalive: true })` (nhớ giới hạn payload < 64KB theo quy chuẩn `keepalive`).

**Answer (EN):**
- **Disqualifies Back/Forward Cache (`bfcache`)**: registering `unload` prevents browsers from caching the full page snapshot for instant Back/Forward restoration, needlessly hurting perceived navigation speed and LCP.
- **Unreliable on mobile**: mobile OSes routinely suspend and evict background tabs without ever firing `unload`, dropping your most important mobile telemetry.
- **Modern standard**: flush batched beacons on **`visibilitychange` (`hidden`)** (with `pagehide` fallback) via `navigator.sendBeacon` or `fetch(..., { keepalive: true })` while keeping payloads under the 64KB keepalive cap.

#### fu-2
**VI:** Làm sao nối kết (correlate) một lỗi hoặc một yêu cầu chậm trên Frontend với đúng trace ở Backend / Microservices (End-to-End Distributed Tracing)?
**EN:** How do you correlate a slow interaction or failed request on the Frontend directly with Backend/Microservice traces (End-to-End Distributed Tracing)?

**Trả lời:**
- **Chuẩn hóa theo W3C Trace Context (`traceparent` header)**: khi frontend thực hiện một hành động (ví dụ bấm "Thanh toán"), SDK OpenTelemetry/RUM tạo một **`traceId`** và gửi kèm header chuẩn **`traceparent: 00-<traceId>-<spanId>-01`** trong HTTP request lên API Gateway / BFF / Microservices.
- **Cấu hình CORS cho header tracing**: nhớ thêm `traceparent`, `tracestate`, `baggage` vào `Access-Control-Allow-Headers` ở backend và chỉ tiêm header này vào **các domain API nội bộ thuộc `propagateTraceHeaderCorsUrls`** (tuyệt đối không bắn `traceparent` ra các API bên thứ 3 vì vừa lộ trace nội bộ vừa làm lỗi CORS preflight!).
- **Nhận lại `Server-Timing` / `X-Request-Id` để khép vòng**: backend trả `Server-Timing` (ví dụ `db;dur=42, cache;desc=hit`) và `X-Request-Id` để ngay cả trong Chrome DevTools lẫn RUM dashboard, kỹ sư nhìn vào một tương tác INP/checkout chậm là biết ngay 80% thời gian kẹt ở React render, ở mạng di động hay ở câu query PostgreSQL cụ thể.

**Answer (EN):**
- **W3C Trace Context propagation**: start a trace span on the frontend interaction and attach the standard **`traceparent`** header to first-party API requests so OpenTelemetry stitches browser spans directly to backend microservice and DB spans.
- **Scoped CORS allowlisting**: allow `traceparent`/`tracestate` in backend CORS headers and restrict header injection strictly to first-party API origins (never third-party endpoints, which triggers CORS failures and leaks trace metadata).
- **Close the loop with `Server-Timing` & `X-Request-Id`**: return `Server-Timing` metrics and correlation IDs from the backend so engineers can instantly separate browser work, network transit, and DB latency on a single waterfall.

#### fu-3
**VI:** Khi tích hợp hệ thống Error Tracking (Sentry) vào ứng dụng React lớn, làm sao chống "Alert Fatigue" (ngập hàng nghìn lỗi rác từ browser extension, mạng rớt, bot)?
**EN:** When integrating Error Tracking (Sentry) into a large React app, how do you prevent "Alert Fatigue" from noisy browser extensions, offline drops, and bot traffic?

**Trả lời:**
- **Lọc nhiễu có chủ đích ngay tại `beforeSend` / `ignoreErrors` & `denyUrls`**: loại bỏ lỗi xuất phát từ `chrome-extension://`, `moz-extension://`, script quảng cáo bên thứ ba, lỗi mạng thuần túy không phải bug code (`ResizeObserver loop limit exceeded`, `AbortError` khi user hủy request có chủ đích).
- **Nhóm lỗi thông minh bằng Custom Fingerprinting**: gom các lỗi cùng nguyên nhân gốc (ví dụ `Failed to fetch /api/orders/123` và `/api/orders/456` gom chung thành 1 issue theo route template) để không tạo ra 500 issue trùng lặp.
- **Cảnh báo theo Tỷ lệ & Tác động Người dùng thay vì Đếm thô (Error Budget / Crash-Free Sessions)**: chỉ bắn Slack/PagerDuty alert khi **Crash-Free Sessions tụt dưới ngưỡng** (ví dụ < 99.5%), hoặc một **issue mới xuất hiện lần đầu ở release mới** ảnh hưởng > N người dùng khác nhau trong 10 phút — không bao giờ alert vì 1 user duy nhất bấm F5 50 lần!
- **Gán chủ sở hữu tự động (Code Owners Integration)**: liên kết `CODEOWNERS` với Sentry để lỗi phát sinh từ `src/features/checkout/*` tự gán thẳng cho team Checkout xử lý thay vì đổ dồn vào một kênh chung không ai đọc.

**Answer (EN):**
- **Aggressive noise filtering**: drop extension scripts (`chrome-extension://`), benign browser quirks (`ResizeObserver loop`), and intentional `AbortError` cancellations via `denyUrls`/`beforeSend`.
- **Normalized fingerprinting**: group errors by route template and root cause rather than raw entity URLs so one outage doesn't spawn 500 duplicate issues.
- **Impact-based alerting**: alert on **Crash-Free Session rate** drops or new-release regressions affecting > *N* unique users within a time window—never raw event counts triggered by one retrying client.
- **Automated ownership routing**: sync `CODEOWNERS` into Sentry so checkout errors route directly to the Checkout squad instead of a noisy unowned channel.
