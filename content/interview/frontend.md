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

**Câu hỏi follow-up thường gặp:** "`async/await` ảnh hưởng gì tới event loop — có tạo ra macrotask mới không?" (Trả lời: `await` tạm dừng hàm async và lên lịch phần còn lại như 1 microtask khi Promise resolve — không tạo macrotask mới, bản chất vẫn chạy trên microtask queue giống `.then()`, chỉ là cú pháp dễ đọc hơn).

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

**Câu hỏi follow-up thường gặp:** "Vì sao đôi khi TypeScript báo lỗi khác nhau giữa object literal check với `interface` so với `type` ở cùng 1 tình huống?" (Trả lời: hành vi type-check cơ bản giống nhau — cả 2 đều dùng structural typing; sự khác biệt chủ yếu ở khả năng merge và cách hiển thị lỗi, không phải ở độ "chặt" của kiểm tra type).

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

**Câu hỏi follow-up thường gặp:** "Fiber architecture (React 16+) thay đổi gì so với reconciler cũ (Stack reconciler)?" (Trả lời: Fiber cho phép **chia nhỏ việc render thành các unit có thể ngắt/tiếp tục** — thay vì render đồng bộ toàn bộ cây 1 lần không ngắt được (có thể block main thread lâu với cây lớn), Fiber cho phép React tạm dừng, ưu tiên công việc khẩn cấp hơn (ví dụ user input), rồi tiếp tục render phần còn lại — nền tảng cho Concurrent Mode/`startTransition`).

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

**Câu hỏi follow-up thường gặp:** "React Compiler (React Forget, giới thiệu gần đây) giải quyết vấn đề này thế nào?" (Trả lời: React Compiler tự động phân tích code ở build-time và tự chèn memoization tương đương `useMemo`/`useCallback` vào đúng chỗ cần thiết, giúp developer không cần tự tay viết/quyết định memoize thủ công — giảm hẳn lớp "premature optimization" này trong tương lai, nhưng hiện tại nhiều codebase vẫn cần hiểu và dùng thủ công).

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

**Câu hỏi follow-up thường gặp:** "Nếu 1 Server Component cần truyền data xuống 1 Client Component, giới hạn gì về kiểu dữ liệu truyền qua props?" (Trả lời: props từ Server → Client Component phải **serializable** — không truyền được function, class instance, Date object chưa serialize, hoặc Symbol; vì props phải đi qua "network boundary" (dù cùng request) dưới dạng dữ liệu tuần tự hóa được, giống như truyền qua JSON).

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

**Câu hỏi follow-up thường gặp:** "`useInsertionEffect` (React 18) khác gì 2 hook trên?" (Trả lời: `useInsertionEffect` chạy **trước cả `useLayoutEffect`**, trước khi DOM mutation thực sự xảy ra — chủ yếu dành cho CSS-in-JS library cần inject style vào `<head>` trước khi layout effect khác đọc layout, tránh đọc sai style chưa được áp — ít khi app-level code cần dùng trực tiếp).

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

**Câu hỏi follow-up thường gặp:** "Memoization bằng closure hoạt động thế nào — viết 1 hàm `memoize` đơn giản?" (Ví dụ trả lời: `function memoize(fn) { const cache = new Map(); return (...args) => { const key = JSON.stringify(args); if (!cache.has(key)) cache.set(key, fn(...args)); return cache.get(key); }; }` — `cache` được giữ sống nhờ closure của hàm trả về, mỗi lần gọi lại hàm đã memoize đều truy cập đúng `cache` đó).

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

**Câu hỏi follow-up thường gặp:** "CSS-in-JS hoặc CSS Modules giải quyết vấn đề specificity như thế nào so với CSS thuần global?" (Trả lời: tự động generate class name unique (hash) cho mỗi component, tránh đụng độ tên class toàn cục và giữ specificity đồng nhất ở mức thấp/dễ đoán — giảm hẳn nhu cầu override bằng `!important` hay ID selector như trong CSS global truyền thống).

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

**Câu hỏi follow-up thường gặp:** "Nếu Lighthouse báo CLS cao, bạn debug và fix thế nào?" (Trả lời: dùng Chrome DevTools Performance panel để tìm chính xác element nào shift và tại thời điểm nào — nguyên nhân thường gặp: ảnh/iframe không có `width`/`height` (hoặc `aspect-ratio`) cố định trước khi load, web font load làm text reflow (FOIT/FOUT — giải quyết bằng `font-display: optional/swap` kết hợp preload), hoặc nội dung động (ads, banner) chèn vào DOM phía trên nội dung đã render).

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

**Câu hỏi follow-up thường gặp:** "Test bị flaky (fail không ổn định) trong CI — bạn debug và fix theo hướng nào?" (Trả lời: thường do race condition về timing — thiếu `await`/`waitFor` đúng chỗ khi chờ async update, hoặc test phụ thuộc vào thứ tự chạy/state chia sẻ giữa các test; fix bằng cách dùng `findBy*`/`waitFor` của RTL thay vì `getBy*` cho element xuất hiện bất đồng bộ, đảm bảo mỗi test tự setup/teardown state độc lập không phụ thuộc test khác).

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

**Câu hỏi follow-up thường gặp:** "Dùng thư viện UI headless (Radix UI, React Aria, Headless UI) có giúp gì cho accessibility so với tự build từ đầu?" (Trả lời: các thư viện này đã implement sẵn đúng ARIA pattern, focus management, keyboard navigation theo chuẩn WAI-ARIA Authoring Practices — tự build từ đầu dễ bỏ sót edge case (ví dụ focus trap với nested modal, xử lý đúng `aria-activedescendant`) mà các thư viện headless đã test kỹ qua nhiều use case thực tế).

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

**Câu hỏi follow-up thường gặp:** "Vì sao không nên đưa data fetch từ API (server state) vào Redux store giống như client state thông thường?" (Trả lời: server state có đặc tính riêng — có thể stale theo thời gian, cần cache theo key, cần refetch khi window focus lại, cần dedupe nhiều request giống nhau cùng lúc, cần retry khi lỗi — tự xây hết các cơ chế này bằng Redux thuần là viết lại những gì React Query/SWR đã giải quyết tốt sẵn; tách riêng giúp code gọn và đúng đúng trách nhiệm từng loại state).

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

**Câu hỏi follow-up thường gặp:** "Viết 1 ví dụ `bind` dùng để tạo partial application (currying đơn giản)?" (Ví dụ trả lời: `function add(a,b){return a+b} const add5 = add.bind(null, 5); add5(3) // 8` — `bind` ngoài việc cố định `this`, còn cố định sẵn các argument đầu tiên, trả về hàm mới chờ nhận argument còn lại).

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

**Câu hỏi follow-up thường gặp:** "Làm responsive card grid tự động đổi số cột theo màn hình mà không cần viết media query — làm thế nào?" (Trả lời: `display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;` — Grid tự tính được bao nhiêu cột vừa với width hiện tại dựa trên `minmax`, mỗi cột tối thiểu 240px và giãn đều phần dư (`1fr`), không cần breakpoint cứng nào).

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

**Câu hỏi follow-up thường gặp:** "Generic type inference hoạt động thế nào — TypeScript tự suy ra `T` từ đâu khi không chỉ định rõ `<T>`?" (Trả lời: TypeScript suy luận `T` từ **kiểu của argument truyền vào** tại call site — ví dụ `getById(users, 1)` với `users: User[]` sẽ tự suy ra `T = User` mà không cần viết `getById<User>(...)` rõ ràng, miễn là đủ thông tin để compiler suy luận chắc chắn).
