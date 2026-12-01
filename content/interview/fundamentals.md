---
title: Kiến thức chung
slug: fundamentals
kind: interview
order: 1
description: CS fundamentals, OOP, design patterns, SOLID, Git, CI/CD
updated: 2026-12-01
---

# 1. Kiến thức chung (CS Fundamentals, OOP, Design Patterns, SOLID, Git, CI/CD)

> Phần của ngân hàng câu hỏi phỏng vấn — câu trả lời ở mức Senior: không chỉ định nghĩa, mà có phân tích, trade-off, ví dụ thực tế và câu hỏi follow-up interviewer hay hỏi tiếp.

### fun-001
<!-- meta: level=senior; tags=javascript,event-loop,concurrency -->
**VI:** Phân biệt giữa `Process` và `Thread`? Tại sao JavaScript là single-threaded nhưng vẫn xử lý được I/O không đồng bộ?
**EN:** What's the difference between a Process and a Thread? Why is JavaScript single-threaded yet still handles async I/O?

**Trả lời chi tiết:**
- **Process**: đơn vị thực thi độc lập của OS, có không gian địa chỉ (address space) riêng, không chia sẻ memory trực tiếp với process khác (muốn giao tiếp phải qua IPC — pipe, socket, shared memory). Tạo/chuyển process tốn chi phí (context switch nặng vì phải đổi cả page table).
- **Thread**: đơn vị nhỏ hơn, sống trong 1 process, chia sẻ heap/memory với các thread cùng process, chỉ có stack + register riêng. Context switch giữa thread rẻ hơn process, nhưng đổi lại phải tự lo race condition/synchronization (mutex, lock) vì memory dùng chung.
- **JavaScript (V8) chạy single-threaded ở tầng execution**: chỉ có 1 call stack, 1 thời điểm chỉ chạy 1 đoạn JS code — tránh hẳn race condition trên biến JS, không cần lock/mutex như Java/C++.
- Nhưng **runtime xung quanh** (browser hoặc libuv trong Node.js) có **thread pool riêng** để chạy các I/O nặng ở background: đọc file, DNS lookup, một số crypto, compression — mặc định libuv dùng 4 thread cho việc này. Khi I/O xong, kết quả được đẩy vào **callback/task queue**, event loop lấy ra chạy tiếp trên main thread.
- Vì vậy: "non-blocking I/O" không có nghĩa là JS code của bạn chạy song song — nó có nghĩa là trong lúc I/O đang chờ (ở thread khác/ở kernel), main thread JS được rảnh ra để xử lý việc khác, rồi quay lại xử lý kết quả I/O khi nó về.
- Ví dụ cụ thể: `fs.readFile()` trong Node không block main thread vì việc đọc đĩa được libuv giao cho thread pool; khi đọc xong, callback được đưa vào queue và event loop gọi lại trên main thread.

**Detailed answer (EN):**
- **Process**: an independent OS execution unit with its own isolated address space; it cannot share memory directly with other processes (communication requires IPC such as pipes, sockets, or shared memory). Creating and switching between processes is expensive (heavy context switches because the OS must swap page tables).
- **Thread**: a lighter execution unit living inside a process that shares the heap and memory space with sibling threads, maintaining only its own stack and registers. Context switching between threads is cheaper than between processes, but shared memory introduces race conditions that require explicit synchronization (mutexes, locks).
- **JavaScript (V8) is single-threaded at the execution layer**: there is a single call stack executing one piece of JS code at a time — eliminating race conditions on JS variables and avoiding the need for locks/mutexes as in Java or C++.
- However, the **surrounding runtime** (the browser or libuv in Node.js) maintains a **separate thread pool** to handle heavy background I/O such as file reads, DNS lookups, certain crypto operations, and compression (libuv defaults to 4 worker threads). Once an I/O operation finishes, its result is pushed onto the **callback/task queue**, and the event loop runs the callback on the main thread.
- Therefore, "non-blocking I/O" does not mean your JS code executes in parallel — it means that while I/O is waiting (in a worker thread or in the OS kernel), the JS main thread remains free to process other work and handles the I/O result once it completes.
- Concrete example: `fs.readFile()` in Node does not block the main thread because libuv offloads the disk read to its thread pool; once done, the callback is queued and invoked by the event loop on the main thread.

**Follow-up:**

#### fu-1
**VI:** Nếu JS single-threaded, `fetch`/HTTP request được xử lý ở background bằng cách nào — có dùng thread pool không?
**EN:** If JS is single-threaded, how are `fetch`/HTTP requests handled in the background — do they use the thread pool?

**Trả lời:**
- **Network I/O không dùng libuv thread pool**: trên hầu hết OS hiện đại, HTTP/TCP socket chạy theo cơ chế non-blocking kết hợp OS event notification (`epoll` trên Linux, `kqueue` trên macOS, `IOCP` trên Windows) — cho phép 1 event loop theo dõi hàng chục nghìn kết nối đồng thời mà không tốn thread riêng cho mỗi request.
- **Khác biệt với file I/O và CPU-bound native**: các lệnh `fs.*` trên POSIX vốn là blocking syscall nên libuv phải đẩy ra thread pool (mặc định 4 thread, chỉnh qua `UV_THREADPOOL_SIZE`); một số hàm `crypto` (như `pbkdf2`, `scrypt`), `zlib` và `dns.lookup` cũng dùng chung pool này.
- **Bẫy thực tế với `dns.lookup`**: vì `dns.lookup` gọi `getaddrinfo` của OS (blocking) nên nó chiếm slot trong libuv thread pool — nếu ứng dụng gọi nhiều HTTP request tới nhiều domain kết hợp đọc file/hash mật khẩu, pool 4 thread dễ bị bão hòa gây latency spike diện rộng; dùng `dns.resolve` (c-ares async) hoặc tăng `UV_THREADPOOL_SIZE` (và cache DNS) sẽ giải quyết.
- **Phía browser**: `fetch` được giao cho Network Process/thread riêng của trình duyệt (tách biệt với renderer main thread); khi nhận đủ response, trình duyệt mới đưa callback/Promise resolution vào microtask queue của JS engine.

**Answer (EN):**
- **Network I/O does not use the libuv thread pool**: on modern operating systems, TCP/HTTP sockets run in non-blocking mode backed by OS event notification primitives (`epoll` on Linux, `kqueue` on macOS, `IOCP` on Windows), letting a single event loop multiplex tens of thousands of concurrent connections without allocating a worker thread per request.
- **Contrast with file I/O and native helpers**: POSIX filesystem calls are blocking syscalls, so libuv offloads `fs.*` operations — along with select `crypto` calls (`pbkdf2`, `scrypt`), `zlib`, and `dns.lookup` — to its fixed-size thread pool (default 4 threads, configurable via `UV_THREADPOOL_SIZE`).
- **The `dns.lookup` bottleneck**: because `dns.lookup` calls the OS's blocking `getaddrinfo`, it competes for the same 4 worker threads as `fs` and `crypto`; under concurrent outbound traffic plus file or hashing workloads, pool saturation can stall unrelated requests — mitigated by tuning `UV_THREADPOOL_SIZE`, caching DNS, or using async `dns.resolve`.
- **In browsers**: `fetch` is delegated to the browser's dedicated network process/threads off the renderer main thread; once response headers or body chunks arrive, the runtime queues the Promise resolution back onto the JS event loop.

#### fu-2
**VI:** Microtask queue và macrotask queue khác nhau thế nào trong Event Loop, và microtask có thể gây starvation ra sao?
**EN:** How do the microtask queue and macrotask queue differ in the Event Loop, and how can microtasks cause starvation?

**Trả lời:**
- **Thứ tự ưu tiên**: sau mỗi macrotask (`setTimeout`, I/O callback, UI click event), runtime sẽ xả **toàn bộ** microtask queue (`Promise.then`, `queueMicrotask`, `MutationObserver`) — kể cả các microtask mới sinh ra trong lúc đang xả — trước khi chuyển sang macrotask tiếp theo hoặc cho trình duyệt render frame.
- **Riêng trong Node.js**: `process.nextTick` còn có mức ưu tiên cao hơn cả Promise microtask và chạy ngay giữa các phase của libuv, nên lạm dụng `nextTick` đệ quy là nguyên nhân kinh điển làm kẹt Event Loop.
- **Starvation trong production**: nếu một vòng lặp đệ quy liên tục lên lịch microtask (`Promise.resolve().then(loop)`), các timer (`setTimeout`), sự kiện I/O mới và thao tác paint trên trình duyệt sẽ bị đói tài nguyên vô thời hạn — UI đơ hoàn toàn hoặc health check server timeout.
- **Cách tránh**: khi chia nhỏ tác vụ dài để nhường Event Loop, dùng `setImmediate` (Node.js) hoặc `setTimeout(fn, 0)` / `scheduler.yield()` (browser hiện đại) để chen vào giữa các macrotask/frame thay vì đẩy tiếp vào microtask queue.

**Answer (EN):**
- **Draining semantics**: after each macrotask (`setTimeout`, I/O callback, DOM event), the runtime drains the **entire** microtask queue (`Promise.then`, `queueMicrotask`, `MutationObserver`) — including newly queued microtasks — before moving to the next macrotask or letting the browser paint.
- **Node.js nuance**: `process.nextTick` runs in its own queue with even higher priority than Promise microtasks between libuv phases, making recursive `nextTick` calls a notorious source of event-loop lockups.
- **Event-loop starvation**: recursively scheduling microtasks prevents timers, incoming I/O callbacks, and browser rendering frames from ever getting a turn — freezing the UI or causing server health checks to time out.
- **Safe yielding**: when chunking heavy work to stay responsive, yield via `setImmediate` (Node.js) or `setTimeout(fn, 0)` / `scheduler.yield()` (modern browsers) so I/O and paint cycles can interleave cleanly.

#### fu-3
**VI:** Khi ứng dụng JS/Node có tác vụ CPU-bound nặng, bạn chọn `worker_threads`, `cluster`/`child_process`, hay Web Workers — trade-off là gì?
**EN:** When a JS/Node app has heavy CPU-bound work, how do you choose between `worker_threads`, `cluster`/`child_process`, and Web Workers — what are the trade-offs?

**Trả lời:**
- **`worker_threads` (Node.js)**: nhẹ hơn process về RAM và thời gian khởi tạo, hỗ trợ chia sẻ bộ nhớ qua `SharedArrayBuffer`/`Atomics` — phù hợp cho tác vụ tính toán nặng bên trong 1 service (parse file lớn, xử lý ảnh/PDF, nén dữ liệu) mà không block HTTP event loop.
- **`cluster` / `child_process` (Node.js)**: tách biệt hoàn toàn memory space nên 1 worker crash hoặc OOM không kéo sập các worker khác; thích hợp chạy tiến trình ngoài hoặc tận dụng đa core trên 1 VM, tuy nhiên trong Kubernetes hiện đại người ta thường chạy nhiều pod single-process để orchestrator tự scale và health-check gọn hơn.
- **Web Workers (Browser)**: đẩy tính toán nặng (chart aggregation, diffing, WASM) ra khỏi main thread để giữ mượt 60fps; nhớ dùng `Transferable` objects (`ArrayBuffer`) để chuyển quyền sở hữu zero-copy thay vì để structured clone tốn CPU và gấp đôi RAM.
- **Kiểm soát tài nguyên**: không tạo worker theo từng request (gây thread thrashing và OOM) — luôn dùng worker pool có giới hạn kích thước (như `piscina` trên Node) kèm hàng đợi có giới hạn và timeout, hoặc tách hẳn sang job queue/service chuyên biệt nếu tác vụ chạy lâu.

**Answer (EN):**
- **`worker_threads` (Node.js)**: lower memory footprint and faster startup than spawning full processes, with optional shared memory via `SharedArrayBuffer`/`Atomics` — ideal for CPU-intensive work inside a service (large JSON/CSV parsing, image/PDF transforms, hashing) without blocking the HTTP loop.
- **`cluster` / `child_process` (Node.js)**: provides full process isolation so a crash or OOM in one worker will not take down siblings; great for running external binaries or utilizing multiple cores on a VM, though in Kubernetes teams generally prefer horizontal scaling across single-process pods for cleaner observability and autoscaling.
- **Web Workers (Browser)**: keep heavy computation (client-side search indexing, data aggregation, WASM) off the main thread to preserve smooth 60fps interactions; pass `Transferable` objects (`ArrayBuffer`) for zero-copy handoff instead of expensive structured cloning.
- **Bounding concurrency**: never spawn a fresh worker per incoming request — use a bounded worker pool (e.g., `piscina` in Node) with queue limits and timeouts, or offload long-running workloads to an async background queue.

---

### fun-002
<!-- meta: level=senior; tags=solid,oop,design-patterns -->
**VI:** Giải thích 5 nguyên tắc SOLID, cho ví dụ thực tế với 1 component React hoặc 1 service backend.
**EN:** Explain the 5 SOLID principles with a real example from a React component or backend service.

**Trả lời chi tiết:**
- **S — Single Responsibility**: 1 module chỉ nên có 1 lý do để thay đổi. Ví dụ React: component `UserProfile` render UI lẫn tự gọi `fetch` lấy data lẫn xử lý form validation là vi phạm — nên tách: custom hook `useUserProfile()` lo data-fetching, component chỉ lo render, hàm validate riêng lo business rule. Lợi ích: đổi API endpoint không phải sửa UI, đổi UI không sợ phá logic fetch.
- **O — Open/Closed**: module nên mở để extend nhưng đóng để sửa code đã chạy ổn. Ví dụ: 1 `PaymentProcessor` nhận vào interface `PaymentStrategy` (Stripe, PayPal, VNPay) — thêm phương thức thanh toán mới = viết thêm 1 class implement interface, không sửa code `PaymentProcessor` cũ. Trong React: 1 component `Button` nhận `variant` prop và render theo config object, thêm variant mới không cần sửa logic render.
- **L — Liskov Substitution**: subtype phải thay thế được base type mà không vỡ hành vi hệ thống. Ví dụ vi phạm: class `Rectangle` có `setWidth/setHeight` độc lập, `Square extends Rectangle` nhưng override để width=height luôn — code nào expect "set width không đổi height" sẽ vỡ khi truyền `Square` vào. Trong frontend: nếu 1 custom `<Input>` component không hỗ trợ đầy đủ props/behavior mà `<input>` chuẩn có (ví dụ không forward `ref`, không bắn đúng event `onChange`), nó không "thay thế" được input chuẩn an toàn.
- **I — Interface Segregation**: không ép 1 class/component phải implement các method/props nó không dùng tới. Ví dụ: 1 interface `Worker` có cả `work()` và `eat()` ép mọi loại worker (cả robot) phải implement `eat()` — nên tách thành `Workable` và `Eatable` riêng. Trong TypeScript, tránh 1 props interface "god object" bắt buộc gần như mọi component phải nhận 20 props không dùng hết.
- **D — Dependency Inversion**: module cấp cao không nên phụ thuộc trực tiếp vào module cấp thấp (chi tiết implementation), cả hai nên phụ thuộc vào abstraction. Ví dụ backend: `OrderService` không nên `new MySQLOrderRepository()` trực tiếp bên trong, mà nhận `OrderRepository` (interface) qua constructor/DI — khi đổi sang Postgres hoặc mock test, chỉ cần đổi implementation được inject vào, không sửa `OrderService`. Trong React: dùng Context để inject 1 "service" (ví dụ `ApiClient`) thay vì import trực tiếp 1 instance cụ thể khắp nơi, giúp test dễ mock hơn.

**Detailed answer (EN):**
- **S — Single Responsibility**: a module should have only one reason to change. React example: a `UserProfile` component that renders UI, calls `fetch` for data, and runs form validation violates SRP — split it into a `useUserProfile()` custom hook for data fetching, a focused component for rendering, and a separate validation utility for business rules. Benefit: changing an API endpoint doesn't require touching UI code, and updating the UI won't break fetching logic.
- **O — Open/Closed**: modules should be open for extension but closed for modifying stable, working code. Example: a `PaymentProcessor` accepting a `PaymentStrategy` interface (Stripe, PayPal, VNPay) — adding a new payment provider means writing a new class that implements the interface without altering existing `PaymentProcessor` code. In React: a `Button` component taking a `variant` prop driven by a configuration map lets you add new variants without modifying its rendering logic.
- **L — Liskov Substitution**: a subtype must be safely substitutable for its base type without breaking expected behavior. Classic violation: a `Rectangle` class with independent `setWidth`/`setHeight` methods subclassed by `Square extends Rectangle`, which overrides them so width always equals height — any code expecting "setting width doesn't change height" breaks when given a `Square`. On the frontend: if a custom `<Input>` component fails to support the standard props/behavior of a native `<input>` (e.g., doesn't forward `ref` or emit standard `onChange` events), it cannot safely substitute for a native input.
- **I — Interface Segregation**: avoid forcing a class or component to implement methods or accept props it doesn't use. Example: a `Worker` interface containing both `work()` and `eat()` forces every worker type (including robots) to implement `eat()` — split it into separate `Workable` and `Eatable` interfaces. In TypeScript, avoid "god object" props interfaces that force components to take 20 props when they only need a few.
- **D — Dependency Inversion**: high-level modules should not depend directly on low-level modules (concrete implementations); both should depend on abstractions. Backend example: `OrderService` should not instantiate `new MySQLOrderRepository()` directly inside itself, but instead accept an `OrderRepository` interface via constructor/DI — switching to Postgres or mocking in tests only requires injecting a different implementation without editing `OrderService`. In React: use Context to inject a service (such as `ApiClient`) rather than importing a concrete instance directly everywhere, making testing and mocking much cleaner.

**Follow-up:**

#### fu-1
**VI:** SOLID có áp dụng được hết cho functional programming và React hooks không, hay chỉ dành cho OOP?
**EN:** Do the SOLID principles still apply to functional programming and React hooks, or are they only for OOP?

**Trả lời:**
- **Bản chất của SOLID là quản lý coupling và thay đổi**, không bị trói buộc vào cú pháp `class` hay `interface` của Java/C# — hoàn toàn ánh xạ tự nhiên sang functional TypeScript và React.
- **SRP & ISP trong React**: tách logic nghiệp vụ phức tạp ra các custom hook nhỏ, rõ trách nhiệm (`useOrderSubmit`, `usePagination`) và truyền prop tối giản (chỉ nhận `avatarUrl`, `name` thay vì cả object `user`) giúp dễ test và tránh re-render thừa.
- **OCP bằng composition**: thay vì nhồi hàng chục flag boolean vào 1 component chung, mở rộng hành vi qua `children`, slot props, render props hoặc higher-order functions (như middleware/pipe) mà không sửa code cốt lõi đang ổn định.
- **DIP không cần DI container nặng nề**: inject dependency qua function parameter, component props hoặc React Context (ví dụ truyền `apiClient` hoặc `analytics` qua Context) để test chỉ cần thay implementation giả mà không cần mock sâu ở tầng module.

**Answer (EN):**
- **SOLID is fundamentally about managing coupling and change**, not `class` syntax — every principle translates cleanly into functional TypeScript and React hooks.
- **SRP & ISP in React**: extract focused custom hooks (`useOrderSubmit`, `usePagination`) and accept narrow prop types (e.g., `avatarUrl` and `name` instead of a full `User` entity) to simplify tests and limit unnecessary re-renders.
- **OCP via composition**: instead of piling boolean flags onto a shared component, extend behavior through `children`, slot props, render props, or composable functions (pipelines/middleware) without modifying stable core code.
- **DIP without heavy DI containers**: inject dependencies through function arguments, props, or React Context (e.g., providing an `apiClient` or `logger`) so tests can swap implementations cleanly without brittle module-level mocks.

#### fu-2
**VI:** Khi nào việc áp dụng SOLID quá cứng nhắc (over-engineering) lại gây hại cho codebase?
**EN:** When does applying SOLID too rigidly (over-engineering) actually hurt a codebase?

**Trả lời:**
- **Premature abstraction**: tạo sẵn `IService`, `Factory`, `Adapter` khi mới chỉ có đúng 1 implementation duy nhất làm tăng indirection — developer phải nhảy qua 5–6 file mới đọc được 1 dòng logic nghiệp vụ.
- **Vỡ vụn do SRP cực đoan**: chia nhỏ quá mức các đoạn logic vốn luôn thay đổi cùng nhau tạo ra "shotgun surgery" — sửa 1 yêu cầu nhỏ phải mở hàng loạt file rời rạc, làm giảm cohesion thay vì tăng.
- **Đoán sai trục thay đổi khi làm OCP sớm**: thiết kế hệ thống plugin/strategy cho những biến thể chưa từng xảy ra thường tạo ra abstraction cứng nhắc; khi yêu cầu thực tế đi hướng khác, sửa abstraction sai tốn công gấp nhiều lần sửa code lặp đơn giản.
- **Nguyên tắc thực tế của Senior**: ưu tiên code rõ ràng, dễ xóa (easy to delete) và áp dụng "Rule of Three" — chỉ trừu tượng hóa khi đã thấy ít nhất 2–3 biến thể thực sự hoặc đau rõ rệt khi test/bảo trì.

**Answer (EN):**
- **Premature abstraction**: introducing `IService`, `Factory`, and `Adapter` layers for a single implementation adds pure indirection, forcing engineers to jump across five files to trace ten lines of business logic.
- **Over-fragmentation from dogmatic SRP**: splitting tightly cohesive logic into dozens of tiny modules can backfire into shotgun surgery — where one simple requirement change touches a sprawling set of files.
- **Speculative OCP traps**: building extension points for hypothetical future requirements often predicts the wrong axis of change, leaving behind rigid abstractions that are far harder to unwind than straightforward duplication.
- **Senior heuristic**: optimize for clarity and replaceability first, following the Rule of Three — extract abstractions only once concrete variations or real testing friction emerge.

#### fu-3
**VI:** Trong TypeScript/React, làm sao nhận biết một component hoặc API đang vi phạm Liskov Substitution (LSP) hoặc Interface Segregation (ISP)?
**EN:** In TypeScript/React, how do you spot violations of Liskov Substitution (LSP) or Interface Segregation (ISP) in components or APIs?

**Trả lời:**
- **Dấu hiệu vi phạm LSP ở wrapper component**: một component mở rộng như `PrimaryButton` bọc quanh `Button` nhưng bỏ rơi props cơ bản (`disabled`, `onClick`, `aria-*`), không forward `ref`, hoặc thay đổi kiểu trả về/hành vi âm thầm (ví dụ throw lỗi thay vì trả `null` như contract gốc).
- **Dấu hiệu vi phạm ISP ở props/types**: component nhận cả object lớn `order` gồm 20 field dù chỉ hiển thị `order.total` và `order.currency` — làm tăng coupling, buộc unit test phải tạo mock object khổng lồ và kích hoạt re-render khi các field không liên quan thay đổi.
- **Bùng nổ boolean props (ISP smell)**: component nhận `isModal`, `isCompact`, `isReadOnly`, `showFooter` với nhiều tổ hợp mâu thuẫn nhau cho thấy interface đang gộp quá nhiều vai trò vào một chỗ.
- **Cách khắc phục**: dùng `ComponentPropsWithoutRef<'button'>` và `forwardRef` (hoặc `ref` prop ở React 19) để giữ nguyên contract gốc (LSP), đồng thời thu hẹp prop interface bằng kiểu tối thiểu/`Pick` và tách thành các component biến thể rõ ràng (ISP).

**Answer (EN):**
- **LSP red flags in wrapper components**: a specialized component like `PrimaryButton` wrapping `Button` silently drops standard props (`disabled`, `onClick`, `aria-*`), fails to forward `ref`, or breaks caller expectations (e.g., throwing where the base contract returns `null`).
- **ISP red flags in props and APIs**: a component accepts an entire 20-field `order` entity when it only renders `total` and `currency` — coupling it to unrelated domain fields, bloating test fixtures, and triggering avoidable re-renders.
- **Boolean prop explosion**: props like `isModal`, `isCompact`, `isReadOnly`, and `showFooter` with mutually incompatible combinations signal a bloated interface trying to serve conflicting use cases.
- **How to fix**: preserve native/base contracts using `ComponentPropsWithoutRef<'button'>` and proper `ref` forwarding (LSP), while narrowing prop contracts to minimal primitives or `Pick` types and splitting distinct variants (ISP).

---

### fun-003
<!-- meta: level=senior; tags=git,workflow -->
**VI:** So sánh `git rebase` và `git merge`. Khi nào dùng cái nào trong team workflow?
**EN:** Compare `git rebase` vs `git merge`. When would you use each in a team workflow?

**Trả lời chi tiết:**
- **git merge**: tạo 1 merge commit mới có 2 parent, giữ nguyên toàn bộ lịch sử commit của cả 2 nhánh kể cả thứ tự thời gian thực tế xảy ra. An toàn tuyệt đối vì không viết lại commit đã tồn tại (immutable history) — phù hợp khi merge vào branch chia sẻ (main/develop) mà nhiều người đang dựa vào.
- **git rebase**: "replay" từng commit của nhánh hiện tại lên trên đầu nhánh base mới, tạo ra **commit mới hoàn toàn** (SHA khác) cho mỗi commit cũ — làm lịch sử thành 1 đường thẳng (linear), dễ đọc hơn (`git log` không có nhánh rẽ ngoằn ngoèo).
- **Rủi ro chính của rebase**: vì commit SHA thay đổi, nếu branch đó đã push lên remote và người khác đã pull/based code trên đó, rebase sẽ làm lịch sử của họ "phân nhánh" với lịch sử mới — gây conflict hàng loạt khi họ push lại. **Nguyên tắc vàng: không bao giờ rebase 1 branch public/shared mà người khác đang build trên đó** (trừ khi cả team đồng thuận và biết cách xử lý force-push).
- **Workflow thực tế phổ biến**: dùng `git pull --rebase` hoặc `git rebase main` trên **branch feature cá nhân, chưa ai khác dựa vào**, để đưa code lên mới nhất của main trước khi tạo PR — giữ history sạch, PR dễ review (diff không lẫn merge commit của người khác). Khi merge PR vào main thì dùng "squash and merge" hoặc merge commit thường tùy convention team, không rebase main.
- **`git rebase -i` (interactive)**: cho phép squash nhiều commit nhỏ (`fixup`, "typo", "wip") thành 1 commit có ý nghĩa trước khi mở PR, sửa lại commit message, hoặc reorder commit — rất hữu ích để giữ lịch sử sạch nhưng tuyệt đối chỉ làm trên local/branch riêng chưa share.

**Detailed answer (EN):**
- **`git merge`**: creates a new merge commit with two parents, preserving the full commit history of both branches along with the exact chronological sequence of changes. Completely safe because it never rewrites existing commits (immutable history) — well-suited for integrating into shared branches (`main`/`develop`) that multiple teammates depend on.
- **`git rebase`**: replays each commit from the current branch on top of the new base branch, producing **brand-new commits** (with new SHAs) for each original commit — resulting in a clean, linear history that is easier to read (`git log` has no tangled branch graph).
- **Primary risk of rebase**: because commit SHAs change, if the branch has already been pushed to a remote and someone else has pulled or branched from it, rebasing causes their history to diverge from the rewritten one — triggering widespread conflicts when they try to push. **Golden rule: never rebase a public/shared branch that others are building on** (unless the entire team explicitly coordinates and knows how to handle a force-push).
- **Common team workflow**: run `git pull --rebase` or `git rebase main` on a **personal feature branch that nobody else depends on** to bring it up to date with `main` before opening a PR — keeping history clean and PR diffs easy to review (free of noisy merge commits). When merging the PR into `main`, use "Squash and merge" or a standard merge commit per team convention — never rebase `main`.
- **`git rebase -i` (interactive)**: lets you squash small intermediate commits (`fixup`, "typo", "wip") into clean, meaningful commits before opening a PR, reword commit messages, or reorder commits — very useful for keeping history clean, strictly on local or unshared branches.

**Follow-up:**

#### fu-1
**VI:** Gặp conflict giữa chừng khi rebase thì xử lý thế nào, và khác gì so với conflict khi merge?
**EN:** How do you handle conflicts partway through a rebase, and how does that differ from a merge conflict?

**Trả lời:**
- **Khác biệt cốt lõi**: `git merge` chỉ so sánh tip cuối cùng của 2 nhánh nên bạn chỉ giải quyết conflict **đúng 1 lần tổng hợp**; còn `git rebase` replay lại từng commit một, nên nếu nhánh có 5 commit cùng sửa 1 vùng code, bạn có thể phải resolve conflict lặp lại nhiều lần.
- **Quy trình xử lý từng bước**: khi rebase dừng ở commit lỗi, sửa conflict trong file → `git add <file>` → chạy `git rebase --continue` (hoặc `--skip` nếu commit đó đã có sẵn ở nhánh đích, `--abort` để quay về nguyên trạng ban đầu an toàn).
- **Đừng nhầm hướng `ours`/`theirs` trong rebase**: ngược với `merge`, trong lúc `rebase` thì `ours` là nhánh base bạn đang rebase lên (ví dụ `main`), còn `theirs` mới là commit từ feature branch của bạn — rất hay chọn nhầm nếu không để ý.
- **Mẹo giảm đau khi rebase branch dài**: squash các commit nhỏ/WIP trước khi rebase để giảm số bước replay, và bật `git config --global rerere.enabled true` (Reuse Recorded Resolution) để Git tự nhớ cách bạn đã resolve conflict và áp lại tự động.

**Answer (EN):**
- **Core difference**: `git merge` compares branch tips and surfaces conflicts **once** as a single consolidated resolution, whereas `git rebase` replays commits sequentially — meaning you may resolve conflicts repeatedly if several commits touch the same lines.
- **Step-by-step workflow**: fix the conflicted files, stage them with `git add <file>`, and run `git rebase --continue` (use `--skip` if the change is already redundant upstream, or `--abort` to bail out cleanly with zero loss).
- **Watch out for flipped `ours`/`theirs` semantics**: unlike `merge`, during a `rebase` `ours` refers to the target base branch (e.g., `main`) and `theirs` refers to your incoming feature commit — a common source of accidental code overwrites.
- **Practical ways to cut conflict fatigue**: squash noisy WIP commits before rebasing so fewer commits are replayed, and enable `git config --global rerere.enabled true` so Git remembers previous conflict resolutions and reapplies them automatically.

#### fu-2
**VI:** Nếu đã lỡ rebase một branch đã push và có người khác đang làm trên đó, bạn cứu tình huống này thế nào và tại sao nên dùng `--force-with-lease`?
**EN:** If you accidentally rebased an already-pushed branch that teammates are working on, how do you recover safely, and why prefer `--force-with-lease`?

**Trả lời:**
- **Luôn dùng `--force-with-lease` thay cho `--force`**: `--force-with-lease` (tốt hơn nữa là kèm `--force-if-includes`) chỉ cho phép ghi đè remote khi ref trên remote khớp đúng trạng thái lần cuối bạn `fetch` — chặn việc vô tình xóa mất commit đồng đội vừa push lên.
- **Đồng bộ lại cho đồng đội khi lịch sử đã bị viết lại**: báo ngay cho người đang dùng nhánh đó không chạy `git pull` thường (vì sẽ tạo merge commit nhân đôi toàn bộ commit cũ và mới); thay vào đó họ chạy `git fetch` rồi `git reset --hard origin/<branch>` (nếu chưa có commit riêng) hoặc `git rebase --onto origin/<branch> <old-base>` (nếu đã có commit local).
- **Tự cứu ở máy local nếu rebase hỏng**: `git reflog` lưu lại toàn bộ lịch sử di chuyển của `HEAD` (thường 30–90 ngày), nên chỉ cần tìm SHA trước khi rebase (hoặc `ORIG_HEAD`) và chạy `git reset --hard ORIG_HEAD` để khôi phục nguyên vẹn.
- **Phòng ngừa ở tầng repo**: bật branch protection trên `main`/`develop` để cấm force-push hoàn toàn ở server, tránh sự cố do thao tác nhầm nhánh.

**Answer (EN):**
- **Prefer `--force-with-lease` over `--force`**: `--force-with-lease` (ideally paired with `--force-if-includes`) rejects the push if the remote branch moved since your last fetch, preventing you from silently wiping out a teammate's freshly pushed commits.
- **Getting teammates back in sync**: tell anyone based on that branch *not* to run a plain `git pull` (which merges duplicate old and new histories); instead, have them run `git fetch` followed by `git reset --hard origin/<branch>` (if they have no local commits) or `git rebase --onto origin/<branch> <old-base>` (to transplant their local commits).
- **Recovering a botched local rebase**: `git reflog` retains prior `HEAD` positions (typically 30–90 days), so running `git reset --hard ORIG_HEAD` (or the pre-rebase SHA from `reflog`) restores your exact prior branch state.
- **Repository guardrails**: enforce branch protection rules on shared branches (`main`, `develop`) to disallow force pushes at the server level.

#### fu-3
**VI:** Khi merge PR vào `main`, team nên chọn "Squash and merge", "Merge commit", hay "Rebase and merge" — trade-off cho việc debug và `git bisect` là gì?
**EN:** When merging PRs into `main`, how should a team choose between "Squash and merge", "Merge commit", and "Rebase and merge" — and what are the trade-offs for debugging and `git bisect`?

**Trả lời:**
- **Squash and merge**: biến mỗi PR thành đúng 1 commit atomic đã qua CI trên `main` — cực kỳ lý tưởng cho `git bisect` (mọi commit trên `main` đều build/pass test) và `git revert` 1 tính năng chỉ cần 1 lệnh; đánh đổi là mất chi tiết các commit nhỏ bên trong PR nếu PR quá lớn.
- **Merge commit**: giữ nguyên toàn bộ commit chi tiết và topology nhánh — hữu ích cho audit tuân thủ hoặc khi merge các nhánh release dài hạn, nhưng làm `git log` rối và cần thêm cờ `--first-parent` khi muốn xem lịch sử theo từng PR hay chạy `git bisect`.
- **Rebase and merge**: giữ lịch sử tuyến tính kèm các commit chi tiết, nhưng nếu developer không tự squash các commit "wip/fix lint" bị lỗi build trước khi merge thì `git bisect` rất dễ vấp commit không compile được.
- **Lựa chọn thực tế của nhiều product team**: chuẩn hóa **Squash and merge** cho feature PR (kèm kỷ luật giữ PR nhỏ, gọn) và chỉ dùng **Merge commit** khi đồng bộ giữa các nhánh dài hạn (như `release/*` ↔ `main`).

**Answer (EN):**
- **Squash and merge**: collapses each PR into a single CI-verified atomic commit on `main`, making `git bisect` reliable (every commit builds and passes tests) and letting you revert an entire feature with one command — the trade-off is losing granular commit history if PRs are oversized.
- **Merge commit**: preserves complete branch topology and individual commit history, which helps with compliance auditing or long-lived release branches, though `git log` gets noisy unless filtered with `--first-parent`.
- **Rebase and merge**: keeps individual commits on a linear history, but breaks `git bisect` unless every intermediate commit in the PR is self-contained, builds cleanly, and passes tests.
- **Pragmatic team default**: use **Squash and merge** for everyday feature PRs (paired with keeping PRs small and focused), and reserve standard **Merge commits** for syncing long-lived release branches.

---

### fun-004
<!-- meta: level=senior; tags=design-patterns,oop,javascript -->
**VI:** Design pattern nào bạn dùng nhiều nhất trong dự án React/Node? Giải thích Factory, Singleton, Observer áp dụng vào code thực tế.
**EN:** Which design patterns do you use most in React/Node projects? Explain Factory, Singleton, and Observer with real code examples.

**Trả lời chi tiết:**
- **Observer pattern**: 1 object (subject) duy trì danh sách observer, khi state đổi thì notify tất cả — đây chính là nền tảng của hầu hết state management: Redux store `subscribe()`, RxJS Observable, `EventEmitter` của Node, và cả React's `useSyncExternalStore` (dùng để subscribe vào external store ngoài React state). Trade-off: dễ gây "hidden coupling" nếu quá nhiều observer lắng nghe chồng chéo, khó trace ai update ai khi debug ở hệ lớn.
  ```js
  class EventBus {
    listeners = {};
    on(event, cb) { (this.listeners[event] ??= []).push(cb); }
    emit(event, data) { this.listeners[event]?.forEach(cb => cb(data)); }
  }
  ```
- **Factory pattern**: ẩn logic tạo object phức tạp/có điều kiện sau 1 hàm chung, caller không cần biết class cụ thể nào được tạo. Ví dụ thực tế: factory tạo API client khác nhau theo environment (dev dùng mock client, prod dùng client thật với retry/interceptor), hoặc factory tạo validator theo field type trong 1 form builder.
  ```js
  function createApiClient(env) {
    if (env === 'test') return new MockApiClient();
    return new HttpApiClient({ retries: 3 });
  }
  ```
- **Singleton pattern**: đảm bảo chỉ có 1 instance duy nhất, dùng cho resource tốn kém để tạo lại (DB connection pool, cấu hình app đọc 1 lần). **Cẩn trọng trong serverless/edge** (AWS Lambda, Vercel Edge Functions): mỗi invocation có thể chạy trên instance container khác, "singleton" tưởng là 1 nhưng thực ra có thể tồn tại nhiều bản song song ở nhiều container — không nên dùng singleton để đảm bảo tính duy nhất toàn cục (global uniqueness) trong môi trường đó, mà cần cơ chế ngoài (DB lock, Redis).
- **Biến thể trong React**: HOC (Higher-Order Component) và render props thực chất là biến thể của **Decorator pattern** — bọc thêm behavior cho component mà không sửa component gốc. Custom hook là cách "functional" để làm điều Decorator/Strategy pattern làm trong OOP.

**Detailed answer (EN):**
- **Observer pattern**: an object (subject) maintains a list of observers and notifies all of them whenever state changes — this underpins most state management tools: Redux store's `subscribe()`, RxJS Observables, Node's `EventEmitter`, and React's `useSyncExternalStore` (used to subscribe to external stores outside React state). Trade-off: can introduce "hidden coupling" when too many overlapping observers subscribe to each other, making it hard to trace what triggered an update in large codebases.
  ```js
  class EventBus {
    listeners = {};
    on(event, cb) { (this.listeners[event] ??= []).push(cb); }
    emit(event, data) { this.listeners[event]?.forEach(cb => cb(data)); }
  }
  ```
- **Factory pattern**: encapsulates complex or conditional object instantiation behind a single function so callers don't need to know which concrete class gets created. Real-world examples: a factory returning different API clients per environment (a mock client in dev/test, a real HTTP client with retries and interceptors in prod), or a factory creating validators by field type in a form builder.
  ```js
  function createApiClient(env) {
    if (env === 'test') return new MockApiClient();
    return new HttpApiClient({ retries: 3 });
  }
  ```
- **Singleton pattern**: guarantees a single instance, typically for resources that are expensive to recreate (DB connection pools, app configuration read once). **Be careful in serverless/edge runtimes** (AWS Lambda, Vercel Edge Functions): each invocation can run on a separate container instance, so a "singleton" can actually exist as multiple concurrent instances across containers — never rely on an in-process singleton for global uniqueness there; use an external coordination mechanism instead (DB lock, Redis).
- **React variants**: HOCs (Higher-Order Components) and render props are essentially variations of the **Decorator pattern** — wrapping a component with extra behavior without modifying the original component. Custom hooks are the functional way to accomplish what Decorator and Strategy patterns do in OOP.

**Follow-up:**

#### fu-1
**VI:** Vì sao Redux Toolkit khuyến khích dùng `createSlice` thay vì tự viết reducer/action thủ công — những pattern nào ẩn sau đó?
**EN:** Why does Redux Toolkit encourage `createSlice` instead of writing reducers and actions manually — what patterns are behind it?

**Trả lời:**
- **Factory pattern**: `createSlice` nhận 1 object cấu hình (name, initialState, reducers) rồi tự sinh ra toàn bộ action type constants, typed action creators và hàm reducer hoàn chỉnh — loại bỏ boilerplate và lỗi gõ sai string action type.
- **Proxy / Copy-on-Write (qua Immer)**: bên trong reducer của `createSlice`, bạn được phép viết code nhìn như mutate trực tiếp (`state.items.push(item)`), còn Immer dùng JS `Proxy` ghi lại thay đổi và tạo ra state immutable mới an toàn — giảm hẳn lỗi quên spread lồng nhau.
- **Facade pattern**: `createSlice` (cùng `configureStore`) đóng gói các API cấp thấp dễ cấu hình sai của Redux thuần (middleware, DevTools, immutability checks) sau một giao diện thống nhất theo chuẩn team.
- **Lưu ý khi dùng**: vẫn phải nắm rõ quy tắc của Immer — trong 1 case reducer chỉ nên *hoặc* mutate `draft` *hoặc* `return` một state mới hoàn toàn, không làm cả hai cùng lúc, và không đưa non-serializable values (class instance, function) vào Redux state.

**Answer (EN):**
- **Factory pattern**: `createSlice` accepts a single configuration object (name, initial state, reducers) and generates action type constants, typed action creators, and the slice reducer automatically — eliminating boilerplate and typo-prone string constants.
- **Proxy / Copy-on-Write via Immer**: slice reducers let you write clean, direct-looking updates (`state.items.push(item)`), while Immer intercepts writes through a JS `Proxy` and produces a safe immutable next state — avoiding error-prone nested object spreads.
- **Facade pattern**: together with `configureStore`, `createSlice` hides low-level Redux plumbing (DevTools wiring, serializability/immutability checks, middleware setup) behind an opinionated, consistent API.
- **Practical gotcha**: developers still need to respect Immer's draft contract — either mutate `state` in place *or* return a brand-new value, never both in the same reducer, and avoid storing non-serializable values in the store.

#### fu-2
**VI:** Tại sao Singleton thường bị coi là anti-pattern khi viết unit test và trong ứng dụng Node.js/SSR?
**EN:** Why is Singleton often considered an anti-pattern for unit testing and in Node.js/SSR applications?

**Trả lời:**
- **Hidden global state làm hỏng unit test**: Singleton giữ trạng thái xuyên suốt giữa các test case, dễ gây test flaky phụ thuộc thứ tự chạy và buộc bạn phải dùng module mock nặng nề (`jest.mock` + `resetModules`) thay vì inject dependency sạch.
- **Rò rỉ dữ liệu giữa các user trong SSR (Next.js/Node)**: một module-level singleton (ví dụ Redux store, React Query `QueryClient`, hoặc biến lưu auth token) được chia sẻ cho mọi request cùng process — nếu đặt dữ liệu theo user vào đó sẽ xảy ra lỗ hổng nghiêm trọng: User A thấy dữ liệu của User B.
- **Ảo giác tính duy nhất khi scale ngang**: trong serverless (AWS Lambda) hay Kubernetes có nhiều pod, mỗi container/process có 1 "singleton" riêng — không thể dùng nó để đảm bảo rate limit, distributed lock hay sequence toàn cục.
- **Cách làm chuẩn ở mức Senior**: chỉ giữ singleton cho tài nguyên hạ tầng dùng chung, không chứa user state (DB connection pool, logger, metrics client) và gắn lifecycle cleanup rõ ràng; với state theo request/SSR và business service, khởi tạo ở composition root (hoặc per-request) và truyền qua Dependency Injection.

**Answer (EN):**
- **Hidden global state breaks unit tests**: singletons leak mutable state across test cases, creating order-dependent flaky tests and forcing brittle module-level mocks (`jest.mock` + `resetModules`) instead of clean dependency injection.
- **Cross-request data leaks in SSR (Next.js/Node)**: storing per-user state (auth headers, Redux store, React Query `QueryClient`) in a module-level singleton shares it across concurrent server requests — risking severe security bugs where User A receives User B's data.
- **False global uniqueness under horizontal scaling**: in multi-pod Kubernetes or serverless runtimes, every process/container gets its own singleton instance, so it cannot enforce global locks, rate limits, or shared caches.
- **Senior alternative**: restrict singletons to stateless/shared infrastructure resources with explicit shutdown hooks (DB pools, loggers), and construct business services or SSR stores per request via composition roots and dependency injection.

#### fu-3
**VI:** Khi dùng Observer/EventBus trong ứng dụng lớn, làm sao tránh "event soup" và rò rỉ bộ nhớ (memory leak)?
**EN:** When using Observer or an EventBus in a large application, how do you avoid "event soup" and memory leaks?

**Trả lời:**
- **Luôn trả về hàm `unsubscribe` (hoặc hỗ trợ `AbortSignal`)**: mọi subscriber đăng ký trong component/service phải dọn dẹp khi unmount/shutdown; nếu không, EventBus giữ strong reference tới callback và toàn bộ closure bên trong gây memory leak và bug "zombie listener".
- **Ép kiểu chặt với TypeScript EventMap**: định nghĩa rõ map `{ [eventName]: PayloadType }` cho EventBus thay vì dùng string tự do, giúp IDE truy vết được ai emit / ai lắng nghe và bắt lỗi payload ngay lúc compile.
- **Chặn dây chuyền sự kiện (cascading events)**: tránh thiết kế `Event A` kích hoạt listener phát `Event B` rồi lại phát `Event C` khiến luồng chạy không thể lần theo; dùng orchestration tường minh hoặc state machine cho nghiệp vụ nhiều bước, chỉ dùng EventBus cho thông báo lỏng lẻo cross-cutting (analytics, audit log, toast).
- **Cô lập lỗi giữa các subscriber**: bọc từng lời gọi listener trong `try/catch` (hoặc `Promise.allSettled` nếu async) kèm logging để một observer bị lỗi không làm sập hay chặn các observer đứng sau nó.

**Answer (EN):**
- **Always expose an `unsubscribe` handle (or accept `AbortSignal`)**: clean up listeners on component unmount or service shutdown; otherwise the bus retains closures indefinitely, causing memory leaks and duplicate "zombie" handlers.
- **Enforce strongly typed event maps**: define a TypeScript `EventMap` tying each event name to its exact payload schema so refactors stay safe and engineers can easily find all publishers and subscribers.
- **Prevent cascading event chains**: avoid `A` triggering `B` triggering `C`, which hides causality and makes debugging painful — use explicit orchestration or state machines for multi-step workflows, reserving pub/sub for decoupled cross-cutting concerns (analytics, audit logs, notifications).
- **Isolate listener failures**: wrap subscriber invocations with error handling (e.g., `try/catch` or `Promise.allSettled`) and telemetry so one misbehaving listener cannot break downstream subscribers.

---

### fun-005
<!-- meta: level=senior; tags=ci-cd,devops,deployment -->
**VI:** CI/CD pipeline của bạn thường có các bước nào? Làm sao đảm bảo zero-downtime deployment?
**EN:** What stages does your typical CI/CD pipeline have? How do you ensure zero-downtime deployment?

**Trả lời chi tiết:**
- **Pipeline stages chuẩn**: lint/format check → type-check (tsc) → unit test → build (bundle/transpile) → integration test → build Docker image/artifact → deploy lên staging → smoke test/E2E trên staging → (manual approval nếu cần) → deploy production theo chiến lược an toàn → health check → (tự động rollback nếu health check fail).
- **Blue-Green deployment**: chạy song song 2 môi trường giống nhau (Blue = đang live, Green = version mới); deploy version mới lên Green, test kỹ, rồi chuyển toàn bộ traffic (qua load balancer/DNS) từ Blue sang Green trong 1 lần — rollback cực nhanh (chuyển traffic về lại Blue) nhưng tốn gấp đôi infra trong lúc chuyển.
- **Canary deployment**: chuyển dần % nhỏ traffic (5% → 25% → 100%) sang version mới, theo dõi metrics/error rate ở mỗi bước, dừng/rollback ngay nếu phát hiện vấn đề — rủi ro thấp hơn blue-green vì giới hạn "blast radius" nhưng phức tạp hơn để setup (cần traffic splitting + monitoring tự động).
- **Rolling update**: thay dần từng instance cũ bằng instance mới (phổ biến trong Kubernetes `Deployment`), đảm bảo luôn có ít nhất N-1 instance phục vụ — cần health check (`readinessProbe`) để load balancer không gửi traffic vào pod chưa sẵn sàng.
- **Feature flags**: tách rời "deploy" (đưa code lên production) khỏi "release" (cho user thấy feature) — code mới deploy nhưng feature flag off, bật dần cho % user, rollback bằng cách tắt flag (không cần deploy lại) nếu có vấn đề — nhanh hơn rollback deployment.
- **Database migration an toàn song song với zero-downtime deploy**: migration phải backward-compatible (code cũ và mới cùng chạy được với schema trong lúc rolling update) — không được xóa cột/đổi kiểu dữ liệu ngay, phải làm theo nhiều bước nhỏ (xem chi tiết ở `database.md` mục migration).
- **Health check trước khi nhận traffic**: load balancer/orchestrator chỉ route traffic vào instance đã pass `/health` hoặc `/ready` endpoint — tránh user gặp lỗi 502/503 trong lúc instance mới đang khởi động (warm up connection pool, cache...).

**Detailed answer (EN):**
- **Standard pipeline stages**: lint/format check → type-check (`tsc`) → unit tests → build (bundle/transpile) → integration tests → build Docker image/artifact → deploy to staging → smoke/E2E tests on staging → (manual approval if required) → safe production deployment → health checks → (automatic rollback if health checks fail).
- **Blue-Green deployment**: maintain two identical environments in parallel (Blue = live, Green = new version); deploy and thoroughly verify the new release on Green, then switch 100% of traffic (via load balancer/DNS) from Blue to Green in one cutover — rollback is near-instant (route traffic back to Blue), at the cost of running double infrastructure during the switch.
- **Canary deployment**: progressively shift a small slice of traffic (5% → 25% → 100%) to the new version while watching metrics and error rates at each step, halting or rolling back immediately if issues surface — lower risk than Blue-Green because it limits the blast radius, though more complex to set up (requires traffic splitting and automated monitoring).
- **Rolling update**: replace old instances with new ones gradually (standard in Kubernetes `Deployment`), keeping at least N-1 instances serving traffic throughout — requires proper health checks (`readinessProbe`) so the load balancer doesn't send traffic to pods that aren't ready yet.
- **Feature flags**: decouple "deploy" (pushing code to production) from "release" (exposing the feature to users) — ship new code behind a disabled flag, enable it gradually for a percentage of users, and roll back instantly by turning the flag off without redeploying — faster than a deployment rollback.
- **Zero-downtime database migrations**: migrations must be backward-compatible so both old and new application versions can run against the schema simultaneously during a rolling update — never drop columns or alter data types in a single step; break them into safe multi-step changes (see `database.md` on migrations).
- **Pre-traffic health checks**: the load balancer/orchestrator only routes requests to instances passing `/health` or `/ready` checks — preventing users from hitting 502/503 errors while a fresh instance is still warming up connection pools or caches.

**Follow-up:**

#### fu-1
**VI:** Làm sao quyết định khi nào cần rollback tự động — dựa vào những metric và ngưỡng nào?
**EN:** How do you decide when to trigger an automated rollback — which metrics and thresholds do you rely on?

**Trả lời:**
- **So sánh Golden Signals giữa bản mới và baseline**: theo dõi tỷ lệ lỗi HTTP 5xx (ví dụ tăng vượt 1% hoặc gấp đôi bản ổn định), latency p95/p99 tăng đột biến, tỷ lệ crash/OOMKill pod và health check fail liên tiếp — so sánh trực tiếp canary với stable giúp tránh rollback oan do biến động traffic tự nhiên.
- **Kết hợp Business/Functional SLI**: nhiều lỗi nghiêm trọng vẫn trả HTTP 200 (ví dụ nút checkout lỗi hoặc thanh toán bị từ chối hàng loạt), nên cần đưa thêm metric nghiệp vụ cốt lõi (conversion/payment error rate, auth failure rate) vào tiêu chí đánh giá.
- **Thiết lập cửa sổ đánh giá (soak window) và lưu lượng tối thiểu**: chờ đủ thời gian (ví dụ 5–10 phút) và đủ số request tối thiểu trước khi kết luận, tránh false positive khi mới có vài request gặp lỗi ngẫu nhiên.
- **Tự động hóa trong CD**: tích hợp controller như Argo Rollouts hoặc AWS CodeDeploy với Prometheus/Datadog để tự động dừng promote, kéo traffic về bản cũ ngay khi vi phạm ngưỡng, đồng thời bắn alert kèm link commit diff cho on-call điều tra.

**Answer (EN):**
- **Compare Golden Signals against a live baseline**: monitor HTTP 5xx error rates (e.g., > 1% or 2× baseline), p95/p99 latency regressions, pod crash/OOMKill spikes, and consecutive health-check failures — comparing canary pods directly against stable pods filters out normal traffic swings.
- **Include business/functional SLIs**: broken features often still return HTTP 200, so track domain-critical signals (checkout failure rate, login failures, empty-result spikes) alongside infrastructure metrics.
- **Enforce a soak window and minimum sample size**: evaluate over a bounded window (e.g., 5–10 minutes) with a minimum request threshold so low-volume noise does not trigger flapping rollbacks.
- **Automate rollback with context**: wire CD tools (Argo Rollouts, AWS CodeDeploy) to Prometheus or Datadog to automatically halt promotion, shift traffic back to the stable revision, and page on-call with the exact deployment diff.

#### fu-2
**VI:** Bạn triển khai Expand-and-Contract pattern thế nào khi cần đổi tên hoặc đổi kiểu dữ liệu một cột DB mà không downtime?
**EN:** How do you implement the Expand-and-Contract pattern when renaming or changing a DB column type with zero downtime?

**Trả lời:**
- **Bước 1 — Expand (Mở rộng tương thích ngược)**: thêm cột mới (cho phép `NULL` hoặc có default không khóa bảng) mà chưa đụng tới cột cũ; deploy code ứng dụng thực hiện **dual-write** (ghi cả cột cũ lẫn cột mới) trong khi vẫn đọc từ cột cũ.
- **Bước 2 — Backfill an toàn**: chạy background job theo từng batch nhỏ có throttle và idempotent để điền dữ liệu lịch sử sang cột mới (tránh table lock, I/O spike và replication lag), sau đó chạy script đối chiếu (parity check) xác nhận 2 cột khớp nhau.
- **Bước 3 — Chuyển luồng đọc (Switch reads)**: deploy phiên bản mới đọc từ cột mới (có thể fallback sang cột cũ nếu cần) nhưng vẫn giữ dual-write trong một khoảng thời gian để nếu phải rollback code cũ thì dữ liệu vẫn toàn vẹn.
- **Bước 4 — Contract (Thu gọn)**: sau khi toàn bộ phiên bản cũ đã ngừng chạy và hết cửa sổ rollback, deploy bản bỏ ghi cột cũ, rồi chạy migration riêng xóa cột cũ (`DROP COLUMN`).

**Answer (EN):**
- **Phase 1 — Expand**: add the new column (nullable or with a non-locking default) without altering the old one, then deploy application code that **dual-writes** to both columns while continuing to read from the old column.
- **Phase 2 — Backfill safely**: run a throttled, resumable, idempotent batch job to copy and transform historical rows into the new column (avoiding long table locks and replica lag), followed by a parity check confirming consistency.
- **Phase 3 — Switch reads**: deploy code that reads from the new column (with optional fallback) while keeping dual-writes active so an emergency rollback to the previous release remains safe.
- **Phase 4 — Contract**: once old releases are fully retired and the rollback window closes, remove writes to the legacy column and drop it in a separate, final migration.

#### fu-3
**VI:** Trong rolling update hoặc shutdown, làm sao đảm bảo in-flight requests không bị drop (graceful shutdown)?
**EN:** During a rolling update or shutdown, how do you ensure in-flight requests are not dropped (graceful shutdown)?

**Trả lời:**
- **Xử lý `SIGTERM` đúng trình tự**: ngay khi nhận `SIGTERM`, chuyển readiness probe sang fail để Load Balancer/Kubernetes ngừng định tuyến request mới, nhưng giữ HTTP server mở thêm một nhịp ngắn (ví dụ `preStop` hook `sleep 5–10s`) nhằm bù độ trễ đồng bộ endpoint của kube-proxy/ALB.
- **Drain request đang chạy**: gọi `server.close()` để ngừng nhận kết nối mới, chờ toàn bộ in-flight HTTP request và job đang xử lý hoàn tất trong một timeout giới hạn (nhỏ hơn `terminationGracePeriodSeconds` của Kubernetes).
- **Đóng tài nguyên sạch sẽ**: sau khi drain xong request, mới đóng DB connection pool, Redis client và flush toàn bộ buffer log/trace trước khi thoát với exit code `0`.
- **Xử lý kết nối dài (WebSocket/SSE)**: chủ động gửi tín hiệu close/reconnect kèm jitter ngẫu nhiên để client tự nối lại sang pod khác mà không tạo ra cơn bão kết nối đồng loạt (thundering herd).

**Answer (EN):**
- **Handle `SIGTERM` with deregistration buffer**: immediately fail the readiness probe so the load balancer/Kubernetes stops routing new traffic, while keeping the server listening briefly (e.g., a 5–10s `preStop` sleep) to absorb async endpoint-update lag.
- **Drain active work**: call `server.close()` to stop accepting new connections and wait for in-flight HTTP requests and active background jobs to finish within a bounded timeout strictly shorter than Kubernetes `terminationGracePeriodSeconds`.
- **Cleanly release resources**: only after requests drain, close DB pools and Redis connections and flush buffered logs/metrics/traces before exiting with code `0`.
- **Long-lived connections (WebSockets/SSE)**: send a graceful close/reconnect signal with randomized jitter so clients spread out their reconnects across healthy pods instead of causing a thundering herd.

#### fu-4
**VI:** CI pipeline ngày càng chậm (20–30 phút) làm nghẽn team — bạn tối ưu thế nào mà không hy sinh độ an toàn?
**EN:** Your CI pipeline has slowed down to 20–30 minutes and is bottlenecking the team — how do you speed it up without sacrificing safety?

**Trả lời:**
- **Đo đạc trước rồi song song hóa**: profile thời gian từng stage để tìm nút cổ chai; chạy song song các job độc lập (lint, `tsc`, unit test, build) và chia nhỏ (shard) bộ integration/E2E test chậm sang nhiều runner.
- **Tận dụng cache và affected graph**: cache dependency theo lockfile, Docker BuildKit layer cache và remote build/test cache (Turborepo/Nx) để PR chỉ build và test các package thực sự bị ảnh hưởng.
- **Phân tầng bộ test theo độ phản hồi**: giữ bộ kiểm tra nhanh, ổn định (< 5–8 phút: type-check, unit test, smoke/contract test) làm gate bắt buộc cho mọi PR; chuyển các bộ E2E nặng toàn hệ thống hoặc load test sang merge queue hoặc chạy định kỳ (nightly).
- **Dùng Merge Queue**: với repo nhiều người merge cùng lúc, Merge Queue (như GitHub Merge Queue) tự động gom batch PR và kiểm chứng trên bản `main` mới nhất trước khi merge — giữ `main` luôn xanh mà developer không phải rebase và chạy lại CI lặp đi lặp lại.

**Answer (EN):**
- **Profile first, then parallelize**: measure stage durations to find true bottlenecks, run independent checks (lint, type-check, unit tests, build) in parallel, and shard slow integration/E2E suites across multiple runners.
- **Invest in caching and affected builds**: enable lockfile dependency caching, Docker layer caching, and remote build/test caches (Turborepo/Nx) so PRs only rebuild and test affected packages.
- **Tier your test suites**: keep PR-blocking checks fast and deterministic (under 5–8 minutes: type-check, unit tests, critical integration tests), and move heavyweight full-regression E2E or load suites to merge queues or scheduled nightly runs.
- **Adopt a Merge Queue**: in high-velocity repos, a merge queue batches and tests PRs against the latest `main` automatically, preventing semantic conflicts on `main` without forcing engineers to manually rebase and re-run CI.

---

### fun-006
<!-- meta: level=senior; tags=algorithms,big-o,data-structures -->
**VI:** Big O là gì? Phân tích độ phức tạp thời gian của thao tác tìm kiếm trong Array, HashMap, Binary Search Tree.
**EN:** What is Big O notation? Analyze time complexity of search operations in Array, HashMap, and Binary Search Tree.

**Trả lời chi tiết:**
- **Big O** mô tả cách thời gian/bộ nhớ thuật toán tăng theo kích thước input `n`, ở **worst case** (trừ khi nói rõ average case) — giúp so sánh thuật toán độc lập với phần cứng/ngôn ngữ cụ thể.
- **Array (chưa sort)**: tìm kiếm phải quét tuần tự → **O(n)**. Nếu đã sort, binary search chia đôi mỗi lần → **O(log n)** — nhưng đổi lại insert/delete giữ array sort tốn O(n) để shift phần tử.
- **HashMap**: hash function map key → index trong bảng (bucket). Trung bình **O(1)** vì hash tốt phân bố đều, truy cập trực tiếp theo index. **Worst case O(n)** khi nhiều key bị **collision** vào cùng 1 bucket (hash function tệ, hoặc tấn công cố ý tạo hash collision — "hash flooding" DoS) — khi đó bucket trở thành linked list/tree phải quét tuyến tính. V8/Node dùng mở (open addressing) hoặc chaining tùy implementation, và tự resize (rehash) khi load factor cao để giữ gần O(1).
- **Binary Search Tree (BST)**: mỗi node có tối đa 2 con, trái nhỏ hơn/phải lớn hơn. Tìm kiếm đi theo chiều cao cây → **O(log n) average** nếu cây cân bằng (height ≈ log n), nhưng **O(n) worst case** nếu cây bị "skewed" (insert theo thứ tự tăng dần liên tục biến BST thành linked list thực chất). Đây là lý do có **AVL Tree** hoặc **Red-Black Tree** — tự rebalance sau mỗi insert/delete để đảm bảo height luôn O(log n), đổi lại overhead rebalance mỗi lần ghi.
- **So sánh thực tế**: HashMap thắng về raw lookup speed nhưng **không giữ được thứ tự** (hoặc phải trả thêm chi phí như `Map` trong JS giữ insertion order) và không hỗ trợ range query hiệu quả (`tìm tất cả key trong khoảng [a,b]`). BST (hoặc B-Tree trong database) lại mạnh về range query, ordered traversal — đó là lý do **database index dùng B-Tree chứ không dùng HashMap** làm cấu trúc chính cho most index (xem `database.md`).

**Detailed answer (EN):**
- **Big O** describes how an algorithm's execution time or memory usage scales with input size `n`, generally in the **worst case** (unless average case is specified) — enabling hardware- and language-independent comparisons.
- **Array (unsorted)**: searching requires a linear scan → **O(n)**. If sorted, binary search halves the search space each step → **O(log n)** — at the trade-off that inserts and deletes to preserve sorted order cost O(n) due to shifting elements.
- **HashMap**: a hash function maps keys to bucket indices in an underlying table. Average lookup is **O(1)** when a good hash function distributes keys evenly for direct index access. **Worst case is O(n)** when many keys suffer **hash collisions** into the same bucket (weak hash function, or a deliberate "hash flooding" DoS attack) — turning that bucket into a linked list/tree requiring linear traversal. Engines like V8/Node use open addressing or chaining depending on the implementation and automatically resize (rehash) as the load factor rises to maintain near-O(1) performance.
- **Binary Search Tree (BST)**: each node has at most two children (left smaller, right larger). Lookups follow the tree's height → **O(log n) average** when balanced (height ≈ log n), but **O(n) worst case** if the tree becomes skewed (continuously inserting sorted values degenerates a BST into a linked list). That is why self-balancing trees like **AVL Trees** and **Red-Black Trees** exist — they rebalance on every insert/delete to guarantee O(log n) height, paying rebalancing overhead on writes.
- **Practical comparison**: HashMaps win on raw point-lookup speed, but they **do not preserve sorted order** (or pay extra overhead like JS `Map` tracking insertion order) and cannot efficiently answer range queries (finding all keys in `[a, b]`). BSTs (and B-Trees in databases) excel at range queries and ordered traversal — which is why **database indexes use B-Trees rather than HashMaps** as the primary structure for most indexes (see `database.md`).

**Follow-up:**

#### fu-1
**VI:** Tại sao database không dùng HashMap làm index chính nếu nó O(1) nhanh hơn B-Tree O(log n)?
**EN:** Why don't databases use HashMaps as their primary index if O(1) is faster than a B-Tree's O(log n)?

**Trả lời:**
- **Hash index không hỗ trợ truy vấn theo thứ tự/khoảng**: vì hàm băm xáo trộn thứ tự key, Hash index chỉ nhanh cho so sánh bằng tuyệt đối (`=`) và bất lực trước range query (`<`, `>`, `BETWEEN`), `ORDER BY`, `MIN`/`MAX` hay prefix `LIKE 'abc%'`.
- **B+Tree tối ưu cho đĩa và SSD (page-based I/O)**: mỗi node B+Tree có kích thước khớp 1 disk page (8KB–16KB) chứa hàng trăm key (high fan-out), nên bảng 100 triệu dòng chỉ có chiều cao khoảng 3–4 tầng — chỉ tốn 3–4 lần đọc page, gần như O(1) trong thực tế (và các tầng trên thường nằm sẵn trong RAM buffer pool).
- **Range scan tuần tự cực nhanh**: các leaf node của B+Tree được nối với nhau thành doubly linked list theo thứ tự tăng dần, giúp quét một khoảng dữ liệu chỉ cần tìm điểm đầu rồi đọc tuần tự cực tối ưu cho cache đĩa.
- **Nhược điểm vận hành của Hash index**: khi bảng phình to phải rehash tốn kém, tính cục bộ bộ nhớ (cache locality) kém và không hỗ trợ tìm kiếm theo prefix của composite index — do đó hầu hết RDBMS (như PostgreSQL) chỉ dùng Hash index cho các trường hợp đặc thù thuần equality lookup.

**Answer (EN):**
- **Hash indexes cannot answer ordered or range queries**: hashing scrambles key order, so a hash index only speeds up exact equality (`=`) and cannot accelerate `<`, `>`, `BETWEEN`, `ORDER BY`, `MIN`/`MAX`, or prefix `LIKE 'abc%'`.
- **B+Trees are built for page-based disk/SSD I/O**: each node maps to an 8KB–16KB disk page holding hundreds of keys (high fan-out), so even a 100M-row table is only 3–4 levels deep — and upper levels stay cached in RAM, making lookups nearly constant time in practice.
- **Fast sequential range scans**: B+Tree leaf pages form a sorted linked list, allowing range queries to locate the start key once and scan sequentially with high I/O efficiency.
- **Operational drawbacks of Hash indexes**: resizing/rehashing large hash tables is costly, cache locality is poor, and composite-key prefix lookups are impossible — so databases like PostgreSQL treat Hash indexes as specialized tools rather than the default.

#### fu-2
**VI:** Trong thực tế, khi nào thuật toán có Big O tốt hơn lại chạy chậm hơn thuật toán có Big O tệ hơn?
**EN:** In practice, when can an algorithm with better Big O complexity actually run slower than one with worse Big O?

**Trả lời:**
- **Kích thước đầu vào `n` nhỏ và hệ số hằng số lớn**: Big O bỏ qua hằng số và chi phí khởi tạo — với mảng nhỏ (< 20–50 phần tử), duyệt tuyến tính O(n) hoặc Insertion Sort O(n²) thường nhanh hơn việc tạo `Map`/hash key hay chạy MergeSort/QuickSort (đó là lý do TimSort trong V8 chuyển sang Insertion Sort cho các đoạn nhỏ).
- **CPU cache locality**: duyệt mảng liên tiếp trong bộ nhớ tận dụng hardware prefetcher và L1/L2 cache hit cực tốt, thường nhanh hơn nhiều so với duyệt linked list hay cấu trúc cây phải nhảy con trỏ lung tung trên heap dù Big O tốt hơn.
- **Áp lực cấp phát bộ nhớ và Garbage Collection**: thuật toán O(n) nhưng tạo ra hàng nghìn object tạm, closure hoặc `Set`/`Map` mới trong hot loop có thể gây GC pause nặng, khiến tổng latency chậm hơn giải pháp in-place đơn giản.
- **Nguyên tắc của Senior**: dùng Big O để loại bỏ thảm họa tăng trưởng (như O(n²) trên hàng chục nghìn item), nhưng khi tối ưu thực tế luôn benchmark với dữ liệu thật và đọc flamegraph trước khi chọn cấu trúc phức tạp.

**Answer (EN):**
- **Small `n` and hidden constant factors**: Big O drops constant overhead — for small collections (under ~20–50 items), a linear scan or insertion sort often beats hashing into a `Map` or running mergesort (which is why V8's TimSort falls back to insertion sort for small runs).
- **CPU cache locality**: iterating a contiguous array plays nicely with hardware prefetching and L1/L2 caches, frequently outperforming pointer-chasing trees or linked structures despite worse asymptotic bounds.
- **Allocation and GC overhead**: an O(n) algorithm that allocates temporary objects, closures, or intermediate maps inside a hot path can trigger heavy garbage collection pauses that outweigh its theoretical CPU savings.
- **Senior rule of thumb**: rely on Big O to rule out scaling cliffs (like O(n²) over tens of thousands of rows), then profile with realistic inputs and flamegraphs before micro-optimizing.

#### fu-3
**VI:** Amortized time complexity là gì? Cho ví dụ với dynamic array (`Array.prototype.push`) hoặc HashMap resize, và khi nào spike latency vẫn là vấn đề?
**EN:** What is amortized time complexity? Give an example with dynamic arrays (`Array.prototype.push`) or HashMap resizing, and explain when latency spikes still matter.

**Trả lời:**
- **Khái niệm**: phân tích khấu hao (amortized) tính chi phí trung bình trên mỗi thao tác trong một chuỗi dài các thao tác liên tiếp, thay vì nhìn riêng thao tác đắt nhất — khác với average-case (vốn phụ thuộc xác suất phân bố đầu vào).
- **Ví dụ thực tế**: `push` vào dynamic array hoặc thêm phần tử vào HashMap có chi phí **O(1) amortized** — phần lớn lần thêm chỉ tốn O(1), thi thoảng khi đầy dung lượng thì cấp phát mảng gấp đôi và copy/rehash tốn O(n), nhưng khoảng cách giữa các lần resize tăng theo cấp số nhân nên chia đều ra vẫn là O(1) mỗi thao tác.
- **Bẫy trong hệ thống nhạy latency (real-time / p99)**: O(1) amortized **không đảm bảo** mọi request đơn lẻ đều O(1) — nếu 1 in-memory HashMap vài triệu key bị rehash đúng lúc đang xử lý HTTP request, request đó (và toàn bộ Event Loop Node.js) có thể bị khựng hàng trăm ms gây p99 spike.
- **Cách giảm spike**: khởi tạo trước dung lượng (pre-allocate) nếu biết kích thước ước lượng, dùng incremental rehashing (như cách Redis chia nhỏ bước rehash qua nhiều tick), hoặc shard dữ liệu sang nhiều map nhỏ.

**Answer (EN):**
- **Definition**: amortized analysis averages the cost per operation across a worst-case sequence of operations, distinguishing it from average-case complexity (which depends on input distribution).
- **Classic examples**: appending to a dynamic array (`push`) or inserting into a HashMap is **O(1) amortized** — most inserts take O(1), while occasional capacity doublings/rehashes cost O(n), occurring geometrically less often so the average cost per insert stays O(1).
- **Production tail-latency pitfall**: amortized O(1) does *not* guarantee worst-case O(1) for an individual request — a single resize/rehash of a multi-million-key in-memory map can freeze a Node.js event loop and trigger a severe p99 latency spike.
- **Mitigation**: pre-size collections when approximate capacity is known, use incremental rehashing (as Redis does incrementally across commands), or shard large maps into smaller partitions.

---

### fun-007
<!-- meta: level=senior; tags=oop,react,design-patterns -->
**VI:** Giải thích sự khác nhau giữa Composition và Inheritance. Tại sao React khuyên dùng Composition?
**EN:** Explain Composition vs Inheritance. Why does React favor Composition over Inheritance?

**Trả lời chi tiết:**
- **Inheritance ("is-a")**: subclass kế thừa toàn bộ implementation của base class, tạo **tight coupling theo chiều dọc** — đổi base class có thể vỡ hành vi của mọi subclass bên dưới ("fragile base class problem"). Hierarchy sâu (A → B → C → D) cũng khiến khó hiểu 1 method cụ thể đang chạy logic từ đâu (phải trace ngược lên nhiều cấp).
- **Composition ("has-a")**: object được ghép từ nhiều piece nhỏ độc lập, mỗi piece có thể thay đổi/thay thế riêng mà không ảnh hưởng piece khác — linh hoạt hơn, dễ test từng phần riêng.
- **React chính thức khuyên composition** (tài liệu React từng có mục riêng "Composition vs Inheritance") vì: component trong React vốn là function/class nhận `props` và trả về UI — mô hình tự nhiên để "ghép" là truyền `children`, render props, hoặc custom hook, không phải tạo hierarchy class kế thừa. Thực tế gần như không ai dùng `class Foo extends BaseComponent` để share logic trong React hiện đại.
- **Ví dụ composition thực tế**:
  ```jsx
  // Thay vì: class SpecialButton extends Button (inheritance)
  function Dialog({ title, children }) {
    return <div className="dialog"><h2>{title}</h2>{children}</div>;
  }
  // Compose: nhúng bất kỳ nội dung nào vào Dialog qua children
  <Dialog title="Xác nhận"><ConfirmForm /></Dialog>
  ```
- **Custom hook là composition cho logic**: thay vì kế thừa 1 "base component" có logic fetch data, ta compose bằng cách gọi `useFetch()` trong nhiều component khác nhau — mỗi component tự quyết dùng hook nào, không bị ép theo 1 cây kế thừa cứng.

**Detailed answer (EN):**
- **Inheritance ("is-a")**: a subclass inherits the full implementation of its base class, creating **vertical tight coupling** — changing the base class can unexpectedly break every subclass beneath it (the "fragile base class problem"). Deep hierarchies (A → B → C → D) also make it difficult to tell where a method's logic actually lives without tracing up multiple levels.
- **Composition ("has-a")**: an object is built by combining small, independent pieces, each of which can be changed or swapped without impacting the others — far more flexible and easier to test in isolation.
- **React explicitly recommends composition** (the React docs even featured a dedicated "Composition vs Inheritance" section) because React components are functions/classes that receive `props` and return UI — the natural model for combining them is passing `children`, render props, or custom hooks rather than building class inheritance trees. In modern React, virtually nobody uses `class Foo extends BaseComponent` to share logic.
- **Real-world composition example**:
  ```jsx
  // Instead of: class SpecialButton extends Button (inheritance)
  function Dialog({ title, children }) {
    return <div className="dialog"><h2>{title}</h2>{children}</div>;
  }
  // Compose: embed any content inside Dialog via children
  <Dialog title="Confirm"><ConfirmForm /></Dialog>
  ```
- **Custom hooks are composition for logic**: instead of inheriting from a "base component" containing data-fetching logic, you compose behavior by calling `useFetch()` across different components — each component chooses which hooks it needs without being constrained by a rigid inheritance hierarchy.

**Follow-up:**

#### fu-1
**VI:** HOC (Higher-Order Component) có phải composition không, và nó khác custom hook thế nào — khi nào vẫn nên dùng HOC?
**EN:** Is an HOC (Higher-Order Component) a form of composition, and how does it differ from custom hooks — when is an HOC still useful?

**Trả lời:**
- **HOC là composition ở tầng hàm bọc component** (`Component => EnhancedComponent`), còn custom hook là composition ở tầng logic thuần bên trong chính function component — không tạo thêm node wrapper nào trong React tree.
- **Nhược điểm của HOC so với custom hook**: lồng nhiều HOC gây "wrapper hell" trên React DevTools, dễ đụng tên props ngầm giữa các HOC, khó suy luận nguồn gốc props khi đọc JSX, và phải xử lý thủ công `forwardRef` cùng static properties.
- **Ưu điểm của custom hook**: dữ liệu vào/ra hoàn toàn tường minh (`const { data, error } = useUser(id)`), TypeScript infer cực tốt, không xung đột tên biến và có thể gọi có điều kiện gián tiếp qua việc tách component hoặc truyền tham số.
- **Khi nào HOC vẫn hữu ích**: khi cần một ranh giới UI/lifecycle mà hook không tự làm được — tiêu biểu là bọc component trong `ErrorBoundary` (vẫn là class component), chặn render trước khi các hook bên trong kịp chạy (như `withAuthGuard`), hoặc tích hợp với legacy class components.

**Answer (EN):**
- **HOCs are component-wrapping composition** (`Component => EnhancedComponent`), whereas custom hooks compose stateful logic directly inside a function component without adding extra wrapper layers to the React tree.
- **Why hooks replaced most HOCs**: stacking HOCs leads to "wrapper hell" in React DevTools, risks silent prop-name collisions, obscures where injected props originate, and requires boilerplate for `ref` forwarding and static method hoisting.
- **Advantages of custom hooks**: inputs and outputs are completely explicit (`const { data, error } = useUser(id)`), TypeScript inference works cleanly, and naming conflicts disappear.
- **Where HOCs still shine**: cross-cutting UI or lifecycle boundaries that hooks cannot express alone — such as wrapping components in a class-based `ErrorBoundary`, gating rendering before inner hooks execute (e.g., `withAuthGuard`), or interoperating with legacy class components.

#### fu-2
**VI:** Compound Component pattern (ví dụ `<Select>`, `<Select.Option>`) hoạt động thế nào và giải quyết vấn đề gì so với config-props?
**EN:** How does the Compound Component pattern (e.g., `<Select>`, `<Select.Option>`) work, and what problems does it solve compared to config props?

**Trả lời:**
- **Cơ chế hoạt động**: component cha quản lý state chung (như `activeTab` hay `selectedValue`) và chia sẻ ngầm qua React Context cho các sub-component con (`<Tabs.List>`, `<Tabs.Trigger>`, `<Tabs.Panel>`), để người dùng tự do sắp xếp bố cục JSX.
- **Giải quyết bùng nổ config-props**: tránh tình trạng 1 component đơn khối phình ra hàng chục props cứng nhắc (`options`, `renderOption`, `headerIcon`, `footerSlot`, `hideDivider`) mỗi khi design thay đổi một chút layout.
- **Tách bạch trách nhiệm (như Radix UI / Headless UI)**: thư viện/component cha lo phần khó (state, keyboard navigation, focus management, ARIA accessibility), còn consumer toàn quyền quyết định markup và styling.
- **Trade-off cần lưu ý**: JSX dài hơn cho các trường hợp cực đơn giản và có thể lỗi runtime nếu developer đặt sub-component ra ngoài Provider cha — khắc phục bằng cách throw lỗi rõ ràng trong hook đọc Context và cung cấp thêm wrapper rút gọn cho case phổ biến.

**Answer (EN):**
- **How it works**: a parent component manages shared state (e.g., `activeTab` or `selectedValue`) and exposes it via React Context to coordinated sub-components (`<Tabs.List>`, `<Tabs.Trigger>`, `<Tabs.Panel>`), giving callers full layout flexibility.
- **Eliminating config-prop explosion**: replaces brittle monolithic APIs packed with dozens of layout props (`renderOption`, `headerIcon`, `hideDivider`, `footerClassName`) that grow endlessly as design variations appear.
- **Clean separation of concerns (popularized by Radix UI / Headless UI)**: the parent owns complex behavior (state transitions, keyboard navigation, ARIA attributes), while consumers own DOM structure and styling.
- **Trade-offs**: slightly more verbose JSX for trivial use cases and potential runtime errors if a sub-component is rendered outside its parent provider — mitigated by clear developer error messages and optional convenience wrappers.

#### fu-3
**VI:** Làm sao composition bằng `children` có thể giúp tối ưu hiệu năng re-render trong React mà không cần `React.memo`?
**EN:** How can composition with `children` optimize React re-renders without needing `React.memo`?

**Trả lời:**
- **Cơ chế tham chiếu React Element**: khi component có state như `<ScrollTracker>` render `{children}`, element `children` thực chất được tạo ở *component cha* bên trên `<ScrollTracker>` — nên khi state bên trong `<ScrollTracker>` thay đổi, tham chiếu `props.children` vẫn giữ nguyên (`prevProps.children === nextProps.children`).
- **React tự động bail out**: thấy element reference không đổi, React bỏ qua việc re-render toàn bộ nhánh `children` nặng bên trong mà không cần bọc `React.memo` hay `useCallback`.
- **Mẫu "Lift content up" / đẩy state xuống dưới**: thay vì đặt state thay đổi nhanh (scroll position, hover, input search, modal open) ở page component cha rồi cố gắng memoize mọi component con nặng, hãy gom state đó vào 1 wrapper nhỏ nhận phần UI nặng qua `children`.
- **Giới hạn cần nhớ**: cơ chế bail out này chỉ có tác dụng khi *wrapper* tự re-render; nếu component cha bên trên re-render thì nó sẽ tạo object `children` mới, lúc đó mới cần cân nhắc tách state tiếp hoặc dùng `React.memo` / React Compiler.

**Answer (EN):**
- **Element reference stability**: when a stateful wrapper like `<ScrollTracker>` renders `{children}`, the `children` React element was instantiated by its *parent* above `<ScrollTracker>`, so its reference stays identical (`prevProps.children === nextProps.children`) when `<ScrollTracker>` updates its own state.
- **Automatic React bailout**: because the element reference did not change, React skips re-rendering the entire `children` subtree without needing `React.memo` or `useCallback`.
- **"Lift content up" in practice**: moving rapidly changing state (scroll, hover, input typing, modal toggles) into a small wrapper that accepts expensive sibling UI as `children` is often simpler and far less fragile than sprinkling `React.memo` everywhere.
- **Important caveat**: the bailout only holds when the wrapper itself re-renders; if the parent above it re-renders, a fresh `children` element is created — at which point further state isolation, `React.memo`, or React Compiler comes into play.

---

### fun-008
<!-- meta: level=senior; tags=distributed-systems,cap-theorem,system-design -->
**VI:** Giải thích CAP theorem. Hệ thống frontend/fullstack của bạn thường ưu tiên C, A, hay P?
**EN:** Explain the CAP theorem. Which do your systems typically prioritize — Consistency, Availability, or Partition tolerance?

**Trả lời chi tiết:**
- CAP theorem: trong 1 hệ phân tán, khi xảy ra **Partition** (network failure giữa các node — điều không thể tránh hoàn toàn trong hệ phân tán thực tế), hệ thống chỉ có thể chọn giữ **Consistency** (mọi node thấy data giống nhau, có thể phải từ chối request nếu không chắc sync) hoặc **Availability** (luôn trả lời request, dù có thể trả data cũ/không đồng bộ) — không thể có cả 2 đồng thời khi có partition.
- Lưu ý quan trọng: CAP chỉ nói về hành vi **khi có partition xảy ra** — khi mạng bình thường, hệ thống vẫn có thể consistent và available cùng lúc. Vì vậy cách hiểu đúng hơn trong thực tế thường dùng khung **PACELC** (khi Partition: chọn A hay C; Else — mạng bình thường: chọn Latency thấp hay Consistency cao).
- **Ví dụ áp dụng thực tế**:
  - E-commerce shopping cart, social feed, "like" count: ưu tiên **AP** (availability) — user luôn muốn thêm được vào cart, thấy feed load được, kể cả nếu data hơi stale vài giây (eventual consistency) — mất availability tệ hơn mất 1 chút consistency.
  - Banking transaction, kiểm tra số dư trước khi trừ tiền, inventory giới hạn (ví dụ bán hàng giới hạn số lượng): cần **CP** (consistency) hơn — chấp nhận request bị từ chối/chậm hơn là để 2 người cùng mua món hàng cuối cùng hoặc rút tiền vượt số dư do đọc data cũ.
- **Liên hệ với các DB cụ thể**: MongoDB/Cassandra theo mặc định thiên về AP (tunable consistency), PostgreSQL/MySQL truyền thống (single-node hoặc sync replication) thiên về CP. Hệ thống thực tế thường mix: dùng DB mạnh consistency cho phần critical (payment), cache/NoSQL AP cho phần UX (session, feed).

**Detailed answer (EN):**
- **CAP theorem**: in a distributed system, when a **Partition** occurs (a network failure between nodes — unavoidable in real distributed systems), the system can only guarantee either **Consistency** (every node sees the same data, potentially rejecting requests if synchronization cannot be guaranteed) or **Availability** (always responding to requests, even if the data returned may be stale/out of sync) — you cannot have both simultaneously during a partition.
- **Important caveat**: CAP only governs behavior **when a partition happens** — under healthy network conditions, a system can be both consistent and available. That's why in practice engineers often use the **PACELC** framework (if Partition: choose A or C; Else — normal network: choose lower Latency or stronger Consistency).
- **Real-world trade-offs**:
  - E-commerce shopping carts, social feeds, "like" counts: prioritize **AP** (availability) — users always expect to add items to their cart and load their feed even if counts or items lag by a few seconds (eventual consistency); losing availability is worse than brief staleness.
  - Banking transactions, checking account balances before debiting, limited-stock inventory (e.g., flash sales): prioritize **CP** (consistency) — rejecting or slowing down a request is far safer than letting two buyers purchase the last item or overdrawing an account due to stale reads.
- **Mapping to real databases**: MongoDB and Cassandra default toward AP (with tunable consistency), while traditional PostgreSQL/MySQL setups (single-node or synchronous replication) lean toward CP. Real-world systems typically mix both: strongly consistent databases for critical flows (payments), and AP caches/NoSQL stores for UX-focused features (sessions, feeds).

**Follow-up:**

#### fu-1
**VI:** Eventual consistency là gì, và UI nên xử lý ra sao để user không thấy dữ liệu cũ sau khi vừa thao tác (read-your-own-writes)?
**EN:** What is eventual consistency, and how should the UI handle stale reads right after a user action (read-your-own-writes)?

**Trả lời:**
- **Định nghĩa**: eventual consistency đảm bảo rằng nếu ngừng có ghi mới, cuối cùng mọi replica sẽ hội tụ về cùng một giá trị — nhưng không cam kết *mất bao lâu* (replication lag có thể từ vài chục ms đến vài giây khi tải cao).
- **Kỹ thuật phía Frontend (Optimistic UI)**: cập nhật ngay cache/UI theo thao tác vừa gửi (ví dụ `onMutate` trong TanStack Query có lưu snapshot để rollback nếu server trả lỗi), giúp trải nghiệm tức thì và che đi độ trễ đồng bộ.
- **Kỹ thuật phía Backend (Read-your-own-writes)**: gắn một mốc thời gian/version ghi gần nhất vào session hoặc cookie, rồi định tuyến các request đọc của chính user đó về primary DB (hoặc replica đã bắt kịp version đó) trong cửa sổ ngắn vài giây sau khi ghi.
- **Phân loại mức độ quan trọng UX**: lượt like hoặc bộ đếm view chấp nhận hơi lệch, nhưng trạng thái thanh toán, số dư hay tồn kho nên hiển thị trạng thái `Pending` tường minh hoặc đọc trực tiếp từ nguồn authoritative thay vì lạc quan quá mức.

**Answer (EN):**
- **Definition**: eventual consistency guarantees that if writes stop, all replicas will eventually converge to the same state — without guaranteeing *how quickly* replication lag clears under load.
- **Frontend mitigation (Optimistic UI)**: update local state/cache immediately upon user action (e.g., TanStack Query `onMutate` with a snapshot rollback on error) so the UI feels instant instead of flashing stale data.
- **Backend mitigation (Read-your-own-writes)**: attach a recent-write timestamp or commit LSN/version token to the user's session and route that user's immediate reads to the primary DB (or a caught-up replica) for a short TTL window.
- **Match UX to business criticality**: social counters tolerate brief staleness, whereas payment confirmations or account balances should show explicit `Pending` states or read from the authoritative primary rather than faking final success.

#### fu-2
**VI:** PACELC mở rộng CAP theorem như thế nào, và tại sao nó thực tế hơn khi đánh giá hệ thống hằng ngày?
**EN:** How does PACELC extend the CAP theorem, and why is it more practical for day-to-day system evaluation?

**Trả lời:**
- **Điểm mù của CAP**: CAP chỉ mô tả sự đánh đổi *khi xảy ra network partition* (**P** → chọn **A** hay **C**), trong khi 99,9% thời gian mạng vận hành bình thường thì CAP không nói gì.
- **Mở rộng của PACELC**: bổ sung thêm vế **E**lse (khi không có partition) → hệ thống vẫn phải đánh đổi giữa **L**atency (độ trễ) và **C**onsistency (tính nhất quán).
- **Ví dụ thực tế**: đồng bộ đa vùng nghiêm ngặt (như Spanner, CockroachDB — nhóm **PC/EC**) cho dữ liệu nhất quán mạnh nhưng chịu độ trễ ghi cao vì phải chờ consensus/replication qua mạng WAN; ngược lại, ghi bất đồng bộ hoặc đọc từ replica gần nhất (như DynamoDB mặc định, Cassandra — nhóm **PA/EL**) giảm latency tối đa nhưng chấp nhận đọc dữ liệu có thể hơi cũ.
- **Giá trị khi thiết kế hệ thống**: PACELC phản ánh đúng bài toán kỹ sư phải cân chỉnh hàng ngày — chọn read replica hay primary, quorum `R + W > N` hay local read, cache TTL ngắn hay dài — thay vì chỉ bàn về kịch bản đứt mạng hiếm gặp.

**Answer (EN):**
- **CAP's blind spot**: CAP only describes behavior *during a network partition* (**P** -> choose **A** or **C**), saying nothing about normal operation when the network is healthy 99.9% of the time.
- **What PACELC adds**: it appends **E**lse (when there is no partition) -> trade off **L**atency versus **C**onsistency.
- **Real-world mapping**: strongly consistent multi-region databases (Spanner, CockroachDB — **PC/EC**) pay higher write latency for cross-region consensus round trips, whereas async-replicated or local-read stores (Cassandra, default DynamoDB — **PA/EL**) prioritize low latency at the cost of potentially stale reads.
- **Why it matters daily**: PACELC captures the exact knobs engineers tune constantly — primary vs read-replica routing, quorum settings (`R + W > N`), and caching strategies — not just rare split-brain failures.

#### fu-3
**VI:** Trong hệ thống AP khi partition kết thúc (network heals), bạn xử lý xung đột dữ liệu (write conflicts) giữa các node thế nào?
**EN:** In an AP system once a network partition heals, how do you resolve conflicting writes across nodes?

**Trả lời:**
- **Last-Write-Wins (LWW)**: chọn bản ghi có timestamp mới nhất — cực kỳ đơn giản nhưng âm thầm làm mất dữ liệu ghi đồng thời và dễ sai lệch do lệch đồng hồ (clock skew) giữa các server (dùng NTP vẫn không hoàn toàn chính xác).
- **Version Vectors / Vector Clocks**: theo dõi quan hệ nhân quả giữa các bản cập nhật để phát hiện xung đột thực sự và giữ lại các bản "siblings" cho tầng ứng dụng tự gộp theo nghiệp vụ (ví dụ gộp 2 giỏ hàng thay vì ghi đè mất sản phẩm).
- **CRDTs (Conflict-free Replicated Data Types)**: thiết kế cấu trúc dữ liệu (counter, set, văn bản cộng tác như Yjs/Automerge) có phép merge mang tính giao hoán và kết hợp về mặt toán học — đảm bảo mọi node luôn hội tụ về cùng kết quả mà không cần khóa trung tâm.
- **Chọn chiến lược theo domain**: LWW chấp nhận được cho trạng thái tạm như "online presence" hay cache profile; còn chỉnh sửa cộng tác cần CRDT/OT, trong khi sổ cái tài chính không nên chọn AP mà phải dùng CP (hoặc append-only ledger với đối soát).

**Answer (EN):**
- **Last-Write-Wins (LWW)**: picks the write with the latest timestamp — trivial to implement, but silently drops concurrent updates and is vulnerable to clock skew across nodes.
- **Version Vectors / Vector Clocks**: track causal history to detect genuinely concurrent writes and surface conflicting siblings for domain-specific merging (e.g., taking the union of two shopping carts rather than overwriting one).
- **CRDTs (Conflict-free Replicated Data Types)**: structure data (counters, sets, collaborative text via Yjs or Automerge) so merges are mathematically commutative, associative, and idempotent — guaranteeing deterministic convergence without coordination.
- **Match strategy to domain**: LWW is fine for ephemeral presence or telemetry, collaborative editors benefit from CRDTs, and financial ledgers should avoid AP conflict resolution altogether in favor of CP or immutable reconciliation logs.

---

### fun-009
<!-- meta: level=senior; tags=git,workflow -->
**VI:** Phân biệt `git cherry-pick`, `git revert`, `git reset`. Khi nào dùng từng lệnh?
**EN:** Differentiate `git cherry-pick`, `git revert`, and `git reset`. When to use each?

**Trả lời chi tiết:**
- **`git cherry-pick <commit>`**: lấy đúng 1 commit cụ thể từ branch/history khác, áp (replay) nó lên branch hiện tại như 1 commit mới (SHA mới). Dùng khi cần hotfix 1 bug đã fix ở branch khác (ví dụ fix ở `main` cần đưa gấp sang branch `release/v1.2` mà không muốn merge toàn bộ main vào).
- **`git revert <commit>`**: tạo ra **commit mới** có nội dung ngược lại với commit cũ, để "undo" thay đổi mà **không xóa lịch sử** — commit cũ vẫn còn đó, chỉ có thêm 1 commit mới phủ nhận nó. An toàn tuyệt đối cho history đã push/public vì không viết lại commit cũ.
- **`git reset`**: di chuyển con trỏ `HEAD`/branch hiện tại tới 1 commit khác, có 3 mode:
  - `--soft`: giữ toàn bộ thay đổi ở staging area (index) — dùng khi muốn gộp lại commit để commit lại khác.
  - `--mixed` (default): giữ thay đổi ở working directory nhưng bỏ khỏi staging — dùng khi muốn unstage để commit lại theo nhóm khác.
  - `--hard`: **xóa hẳn** thay đổi khỏi working directory luôn, nguy hiểm vì mất code chưa commit — chỉ dùng khi chắc chắn không cần gì ở đó, và **tuyệt đối không dùng trên commit đã push** (nó xóa khỏi lịch sử local, push lại phải force — phá lịch sử người khác nếu họ đã pull).
- **Quy tắc chọn**: branch cá nhân/local chưa push → `reset` thoải mái để sửa lịch sử. Branch đã push/shared → chỉ dùng `revert` để undo (giữ lịch sử minh bạch, không cần force-push).

**Detailed answer (EN):**
- **`git cherry-pick <commit>`**: takes a single specific commit from another branch/history and replays it onto the current branch as a new commit (new SHA). Useful when backporting a hotfix already committed elsewhere (e.g., porting a bug fix from `main` to `release/v1.2` without merging all of `main`).
- **`git revert <commit>`**: creates a **new commit** with the inverse diff of the target commit to undo its changes **without rewriting history** — the old commit remains intact and the new commit negates it. Completely safe for pushed/public branches because existing history is untouched.
- **`git reset`**: moves the current `HEAD`/branch pointer to a different commit, with three modes:
  - `--soft`: keeps all changes in the staging area (index) — useful when squashing or re-committing changes differently.
  - `--mixed` (default): keeps changes in the working directory but removes them from staging — useful for unstaging work to reorganize into cleaner commits.
  - `--hard`: **permanently discards** changes from the working directory — risky because uncommitted code is lost; use only when you are sure nothing there is needed, and **never on already-pushed commits** (it removes them from local history, forcing a force-push that breaks teammates' branches if they have already pulled).
- **Rule of thumb**: on local/unpushed personal branches, use `reset` freely to clean up history. On pushed/shared branches, always use `revert` to undo changes (keeping history transparent with no force-push required).

**Follow-up:**

#### fu-1
**VI:** Khi `git revert` một merge commit có lưu ý đặc biệt gì, và chuyện gì xảy ra nếu sau đó muốn merge lại chính nhánh đó?
**EN:** What special gotchas apply when running `git revert` on a merge commit, and what happens if you later want to re-merge that same branch?

**Trả lời:**
- **Bắt buộc chỉ định `-m <parent-number>`**: merge commit có 2 parent nên Git không tự biết bạn muốn quay về trạng thái của nhánh nào; thông thường dùng `git revert -m 1 <merge-sha>` để giữ lại mainline (`main` là parent 1) và đảo ngược phần code từ feature branch (parent 2).
- **Bẫy kinh điển khi merge lại về sau**: `git revert` chỉ hoàn tác *thay đổi nội dung file*, còn các commit của feature branch vẫn nằm trong lịch sử tổ tiên (ancestry) của `main`; nếu bạn sửa thêm 1 bug trên nhánh cũ rồi merge lại vào `main`, Git thấy các commit cũ "đã có rồi" nên **bỏ qua toàn bộ**, khiến code ban đầu biến mất âm thầm.
- **Cách merge lại đúng chuẩn**: trước khi merge lại nhánh feature, bạn phải chạy `git revert <revert-commit-sha>` ("revert cái revert") trên `main` để khôi phục lại thay đổi gốc, hoặc rebase/tạo lại commit mới với SHA khác trên nhánh feature.
- **Cách né bẫy từ đầu**: nếu team dùng **Squash and merge** cho PR thì mỗi feature chỉ là 1 commit thông thường (1 parent), việc `git revert` và mở PR lại về sau hoàn toàn đơn giản, không vướng rắc rối `-m`.

**Answer (EN):**
- **You must pass `-m <parent-number>`**: because a merge commit has two parents, Git needs to know which lineage to keep — usually `git revert -m 1 <merge-sha>` keeps the mainline (`main`, parent 1) and backs out the merged feature branch (parent 2).
- **The classic re-merge trap**: reverting a merge commit undoes the *file diff* while leaving the feature branch's commits in `main`'s commit ancestry; if you later add a fix to that branch and merge it again, Git assumes the earlier commits are already integrated and silently drops them.
- **How to re-merge properly**: either revert the revert commit first (`git revert <revert-commit-sha>`) before merging the new fix, or rebase/recreate the feature branch commits so they carry new SHAs.
- **Avoiding the problem altogether**: teams using **Squash and merge** land each PR as a regular single-parent commit, making future reverts and re-submissions completely straightforward.

#### fu-2
**VI:** Dùng `git cherry-pick` nhiều giữa các branch (ví dụ release branch và `main`) có rủi ro gì, và làm sao quản lý cho sạch?
**EN:** What are the risks of heavy `git cherry-pick` usage across branches (e.g., release branches and `main`), and how do you keep it clean?

**Trả lời:**
- **Tạo commit trùng lặp khác SHA**: cherry-pick tạo một commit hoàn toàn mới trên nhánh đích; nếu sau này 2 nhánh bị merge chéo vào nhau, Git khó nhận ra hai bản patch giống nhau dẫn tới duplicate conflict khó hiểu.
- **Đứt gãy phụ thuộc ngầm**: bốc lẻ 1 commit mà quên các commit nền tảng trước đó có thể vẫn áp patch thành công nhưng gây lỗi compile hoặc lỗi logic âm thầm ở runtime.
- **Giữ dấu vết bằng cờ `-x`**: luôn dùng `git cherry-pick -x <sha>` để Git tự ghi dòng `(cherry picked from commit ...)` vào commit message, giúp kiểm tra xem bản release đã có đủ hotfix hay chưa.
- **Kỷ luật luồng đi một chiều**: luôn merge hotfix vào `main` trước rồi mới cherry-pick xuống nhánh `release/*` (thay vì sửa trực tiếp trên release rồi quên port ngược về `main` gây tái phát bug ở bản phát hành sau).

**Answer (EN):**
- **Duplicate commits with divergent SHAs**: cherry-picking creates a brand-new commit on the target branch, which can trigger confusing duplicate conflicts if the two branches are ever merged later.
- **Hidden dependency drift**: plucking an isolated commit that subtly depends on earlier unpicked changes can apply cleanly yet fail at build time or introduce silent runtime regressions.
- **Preserve traceability with `-x`**: always run `git cherry-pick -x <sha>` so Git appends `(cherry picked from commit ...)` to the message, making release audits and patch verification easy.
- **Keep fixes flowing in one direction**: land hotfixes on `main` first and cherry-pick down to `release/*` branches — avoiding the classic mistake of patching a release branch and forgetting to port the fix back to `main`.

#### fu-3
**VI:** Bạn đã lỡ chạy `git reset --hard` làm mất commit vừa làm ở local — có cứu lại được không và giới hạn của cách cứu này là gì?
**EN:** You accidentally ran `git reset --hard` and lost recent local commits — can you recover them, and what are the limits of recovery?

**Trả lời:**
- **Commit đã tạo gần như luôn cứu được**: `git reflog` lưu nhật ký mọi lần thay đổi vị trí `HEAD` ở local — chỉ cần tìm SHA của commit trước khi reset rồi chạy `git reset --hard <sha>` hoặc `git checkout -b rescue <sha>`.
- **Thời hạn giữ dữ liệu của Git**: các commit bị tách nhánh ("dangling commits") chưa bị xóa ngay mà nằm lại trong `.git/objects` cho đến khi Git garbage collection chạy quá hạn (`gc.reflogExpireUnreachable` mặc định 30 ngày).
- **Giới hạn không thể cứu bằng Git**: mọi thay đổi **chưa từng commit** (untracked hoặc modified trong working directory) bị `git reset --hard` đè mất sẽ không nằm trong Git object database — chỉ may ra cứu được nếu trước đó đã `git add` (dạng dangling blob qua `git fsck --lost-found`) hoặc còn lưu trong Local History của IDE.
- **Thói quen an toàn**: trước khi chạy các lệnh ghi đè mạnh (`reset --hard`, `rebase`, `clean -fd`), hãy tạo nhanh 1 commit WIP hoặc `git stash -u` để luôn có điểm quay lui.

**Answer (EN):**
- **Committed work is almost always recoverable**: `git reflog` logs every local `HEAD` movement — grab the pre-reset commit SHA and restore it with `git reset --hard <sha>` or `git checkout -b rescue <sha>`.
- **Retention window**: unreachable ("dangling") commits stay in `.git/objects` until garbage collection prunes them after expiry (`gc.reflogExpireUnreachable` defaults to 30 days).
- **Hard recovery limits**: uncommitted working-tree edits wiped by `git reset --hard` were never recorded as commits and cannot be restored from `reflog` — your only chances are `git fsck --lost-found` (if changes were previously staged with `git add`) or your IDE's Local History.
- **Safe engineering habit**: take a quick WIP commit or `git stash -u` before running destructive commands (`reset --hard`, `clean -fd`) so you always have a clean rollback anchor.

---

### fun-010
<!-- meta: level=senior; tags=system-design,load-balancing,networking -->
**VI:** Giải thích nguyên lý hoạt động của Load Balancer. Các chiến lược load balancing phổ biến (Round Robin, Least Connections, IP Hash) khác nhau thế nào?
**EN:** Explain how a Load Balancer works. How do strategies like Round Robin, Least Connections, and IP Hash differ?

**Trả lời chi tiết:**
- Load balancer đứng trước nhiều server instance, nhận hết traffic rồi phân phối sang các instance theo 1 thuật toán — mục tiêu: không server nào bị quá tải trong khi server khác rảnh, tăng availability (nếu 1 instance die, LB tự route traffic tránh nó qua health check).
- **Round Robin**: xoay vòng tuần tự qua từng server theo thứ tự cố định — đơn giản, hiệu quả khi các request có tải tương đương nhau và server có công suất giống nhau. Nhược điểm: không biết server nào đang busy thực sự, có thể dồn request vào server đang xử lý việc nặng.
- **Least Connections**: gửi request mới tới server đang có **ít connection đang mở nhất** — tốt hơn khi request có thời gian xử lý không đều (1 vài request nặng, chạy lâu) vì cân bằng theo tải thực tế chứ không chỉ theo số lượng request.
- **IP Hash**: hash địa chỉ IP client để luôn map tới cùng 1 server ("sticky session") — cần thiết khi server lưu session **in-memory** (không dùng session store ngoài như Redis), vì user phải luôn được route tới đúng server đang giữ session của họ.
- **Layer 4 vs Layer 7 load balancing**: L4 (TCP/UDP level) nhanh hơn, chỉ nhìn IP/port, không hiểu nội dung HTTP; L7 (application level, ví dụ Nginx/Envoy) hiểu được HTTP header/path, cho phép route theo path (`/api/*` → service A, `/static/*` → CDN) hoặc theo cookie.
- **Liên hệ frontend/auth**: nếu dùng sticky session (IP Hash) cho session-based auth, sẽ gặp vấn đề khi scale horizontal và user đổi IP (mobile network chuyển mạng) hoặc khi cần thêm/xóa server (rebalance lại hash). Giải pháp hiện đại: dùng JWT stateless (không cần sticky) hoặc session store tập trung (Redis) để mọi server đều đọc được session, không cần sticky session nữa.

**Detailed answer (EN):**
- A load balancer sits in front of multiple server instances, accepts all incoming traffic, and distributes it across backends using a routing algorithm — preventing any single server from being overloaded while others sit idle, and improving availability (if an instance goes down, the LB automatically stops routing to it via health checks).
- **Round Robin**: cycles sequentially through servers in a fixed order — simple and effective when requests have similar cost and servers have equal capacity. Drawback: unaware of real-time server load, so it may keep dispatching traffic to a server bogged down by heavy requests.
- **Least Connections**: sends each new request to the server with the **fewest active open connections** — works better when request processing times vary significantly (some heavy, long-running requests), balancing based on actual active load rather than raw request counts.
- **IP Hash**: hashes the client's IP address to consistently map them to the same server ("sticky sessions") — needed when servers hold session state **in-memory** (without an external session store like Redis), ensuring a user always reaches the server holding their session.
- **Layer 4 vs Layer 7 load balancing**: L4 (TCP/UDP level) is faster and only inspects IP/port without parsing HTTP contents; L7 (application level, e.g., Nginx/Envoy) understands HTTP headers, paths, and cookies, enabling path-based routing (`/api/*` → service A, `/static/*` → CDN) or cookie-based routing.
- **Frontend/auth implications**: relying on sticky sessions (IP Hash) for session-based auth creates problems during horizontal scaling, when users switch IPs (e.g., mobile networks changing cells/Wi-Fi), or when adding/removing servers (hash rebalancing). Modern approach: use stateless JWTs (no stickiness needed) or a centralized session store (Redis) so any server can read any user's session.

**Follow-up:**

#### fu-1
**VI:** Health check của Load Balancer hoạt động thế nào, và thiết kế health check sai có thể gây outage ra sao?
**EN:** How do Load Balancer health checks work, and how can a poorly designed health check cause an outage?

**Trả lời:**
- **Tách biệt Liveness và Readiness**: Liveness kiểm tra process có bị treo/deadlock không (fail → khởi động lại container), còn Readiness kiểm tra instance đã sẵn sàng nhận traffic chưa (fail → rút khỏi pool của LB mà không kill process).
- **Health check quá nông (shallow)**: chỉ trả về `200 OK` cố định mà không kiểm tra trạng thái cốt lõi (ví dụ app chưa load xong config hoặc worker bị sập) khiến LB tiếp tục đổ traffic vào server đang lỗi và trả 500 hàng loạt cho user.
- **Health check quá sâu (deep — bẫy phổ biến nhất)**: nếu `/health` đi ping DB/Redis/downstream service, chỉ cần DB chập chờn 2 giây là **tất cả** instance đồng loạt fail health check → LB loại hết mọi server khỏi pool (hoặc Kubernetes restart cả cụm), biến một sự cố nhỏ thành outage toàn hệ thống thay vì degraded mode.
- **Tinh chỉnh tham số an toàn**: giữ endpoint `/health` nhẹ, không chạy query nặng, đặt timeout ngắn hơn interval và yêu cầu fail liên tiếp `N` lần (ví dụ 2–3 lần) mới đánh dấu unhealthy để tránh nhiễu mạng thoáng qua.

**Answer (EN):**
- **Separate Liveness from Readiness**: Liveness detects deadlocked/wedged processes (triggers a restart), whereas Readiness determines whether an instance should receive traffic (removes it from the LB pool without killing it).
- **Too shallow**: an endpoint that blindly returns `200 OK` without checking essential local readiness lets the LB keep routing traffic to a misconfigured or broken instance, serving 500s to users.
- **Too deep (the classic cascading-outage trap)**: if `/health` checks shared downstream dependencies like Postgres or Redis, a 2-second DB hiccup causes *every* backend instance to fail simultaneously — emptying the LB pool or triggering mass restarts instead of graceful degradation.
- **Safe configuration**: keep health endpoints lightweight (no heavy queries), set timeouts strictly below probe intervals, and require multiple consecutive failures before marking an instance unhealthy to tolerate transient blips.

#### fu-2
**VI:** Khi ứng dụng dùng WebSockets hoặc gRPC (HTTP/2), Load Balancer gặp vấn đề gì và bạn xử lý thế nào?
**EN:** What challenges arise with Load Balancers when using WebSockets or gRPC (HTTP/2), and how do you handle them?

**Trả lời:**
- **Vấn đề kết nối dài (long-lived connection) trên L4 LB**: HTTP/2 (gRPC) và WebSocket ghép rất nhiều request/message qua 1 kết nối TCP duy nhất — L4 LB chỉ cân bằng tải lúc *mở kết nối*, nên toàn bộ traffic sau đó bị ghim chặt vào 1 pod cũ ngay cả khi bạn vừa auto-scale thêm pod mới.
- **Giải pháp cho gRPC**: dùng **L7 HTTP/2-aware proxy** (Envoy, NGINX, AWS ALB hỗ trợ gRPC) để phân phối ở mức từng RPC request thay vì từng kết nối TCP, hoặc dùng client-side load balancing kết hợp service discovery.
- **Giải pháp cho WebSocket**: dùng thuật toán **Least Connections**, cấu hình idle timeout hợp lý kèm heartbeat ping/pong, và tách trạng thái ra ngoài bằng Redis Pub/Sub hoặc message broker để client reconnect sang bất kỳ server nào cũng hoạt động liền mạch.
- **Cân bằng lại khi scale**: thiết lập tuổi thọ tối đa cho kết nối (như `max_connection_age` kèm jitter trong gRPC) để các kết nối cũ chủ động đóng và nối lại định kỳ, giúp traffic tự trải đều sang các pod mới được mở rộng.

**Answer (EN):**
- **Long-lived connection pinning on L4 LBs**: gRPC (HTTP/2) and WebSockets multiplex many calls/messages over one persistent TCP socket — an L4 load balancer only makes routing decisions at connection setup, pinning all subsequent traffic to existing pods even after autoscaling adds new capacity.
- **Handling gRPC**: use an **L7 HTTP/2-aware proxy** (Envoy, NGINX, AWS ALB with gRPC) that load-balances per individual RPC stream, or adopt client-side load balancing backed by service discovery.
- **Handling WebSockets**: favor **Least Connections** routing, tune idle timeouts with heartbeat pings, and externalize pub/sub state (e.g., Redis Pub/Sub or a broker) so clients can reconnect to any backend pod seamlessly.
- **Rebalancing after scale-outs**: configure periodic connection cycling (`max_connection_age` with jitter in gRPC) so long-lived clients gracefully reconnect and spread across newly added instances.

#### fu-3
**VI:** Bản thân Load Balancer có thể trở thành Single Point of Failure (SPOF) không? Hệ thống production đảm bảo High Availability cho tầng LB thế nào?
**EN:** Can the Load Balancer itself become a Single Point of Failure (SPOF)? How do production systems make the LB layer highly available?

**Trả lời:**
- **Có — nếu chỉ chạy 1 node LB đơn lẻ**: toàn bộ traffic đều đi qua đó nên LB vừa là SPOF khi phần cứng/OS hỏng, vừa là nút cổ chai băng thông khi traffic tăng đột biến.
- **Môi trường tự vận hành (on-prem/bare-metal)**: chạy cặp LB Active-Passive hoặc Active-Active dùng VRRP (`Keepalived`) chia sẻ một Virtual IP (VIP) tự động failover trong vài giây, hoặc dùng BGP ECMP phân tải thẳng ở tầng router sang nhiều node LB song song.
- **Môi trường Cloud (AWS ALB/NLB, GCP LB, Cloudflare)**: managed LB thực chất là một cụm phân tán trải trên nhiều Availability Zone phía sau DNS hoặc Anycast IP, tự động scale và thay thế node lỗi mà ứng dụng không cần can thiệp.
- **Giám sát ở chính tầng LB**: theo dõi tách biệt `LB 5xx` (lỗi ở proxy/hết capacity) với `Target 5xx` (lỗi ở app), theo dõi hàng đợi kết nối và bật cross-zone load balancing có cân nhắc chi phí băng thông liên vùng.

**Answer (EN):**
- **Yes — a single LB instance is a classic SPOF** and throughput bottleneck because all ingress traffic funnels through it.
- **Self-hosted / on-prem HA**: deploy redundant LB pairs in Active-Passive or Active-Active mode using VRRP (`Keepalived`) with a floating Virtual IP (VIP) for fast failover, or BGP ECMP routing across a fleet of LB nodes.
- **Cloud-managed HA (AWS ALB/NLB, GCP LB, Cloudflare)**: cloud load balancers operate as distributed fleets spanning multiple Availability Zones behind DNS or Anycast IPs, transparently healing and scaling under traffic spikes.
- **Observability at the LB layer**: monitor `LB 5xx` separately from `Target 5xx`, watch connection queue depth/resets, and evaluate cross-zone load balancing against inter-AZ data-transfer costs.

---

### fun-011
<!-- meta: level=senior; tags=javascript,nodejs,memory-management -->
**VI:** Memory leak là gì? Cách phát hiện và fix memory leak trong ứng dụng JavaScript (frontend & Node.js)?
**EN:** What is a memory leak? How do you detect and fix memory leaks in JavaScript apps (frontend & Node.js)?

**Trả lời chi tiết:**
- Memory leak: bộ nhớ được cấp phát nhưng không bao giờ được garbage collector thu hồi dù không còn được dùng tới nữa — vì vẫn còn 1 **reference** nào đó (trực tiếp hoặc gián tiếp) giữ nó sống. Qua thời gian, memory usage tăng dần không giảm → cuối cùng crash (OOM) hoặc chậm dần do GC phải quét heap lớn hơn liên tục.
- **Nguyên nhân phổ biến ở frontend**:
  - Event listener đăng ký (`addEventListener`) nhưng không `removeEventListener` khi component unmount — listener vẫn giữ reference tới closure/DOM node cũ.
  - `setInterval`/`setTimeout` không được `clearInterval`/`clearTimeout` khi component/page không còn cần nữa.
  - Closure giữ reference tới object lớn không cần thiết (ví dụ callback giữ cả `this` của 1 component đã unmount).
  - **Detached DOM nodes**: node bị xóa khỏi DOM tree nhưng JS code vẫn giữ reference tới nó (ví dụ lưu trong 1 array cache) — node đó không được GC vì vẫn có reference, dù không còn hiển thị.
- **Nguyên nhân phổ biến ở Node.js**: global cache không có giới hạn kích thước (unbounded `Map`/object dùng làm cache, mỗi request thêm data vào mà không bao giờ xóa), closure trong middleware giữ reference request/response object lâu hơn cần thiết, event emitter đăng ký listener mới mỗi request mà không gỡ (`maxListeners` warning là dấu hiệu).
- **Công cụ phát hiện**:
  - Frontend: Chrome DevTools → tab Memory → chụp **heap snapshot** tại 2 thời điểm khác nhau (trước/sau 1 action lặp lại nhiều lần), dùng chức năng "Comparison" để xem object nào tăng lên bất thường mà không giảm.
  - Node.js: chạy với `--inspect`, dùng Chrome DevTools kết nối remote, hoặc dùng `clinic.js`/`heapdump` để lấy snapshot định kỳ trên production, so sánh RSS/heap used theo thời gian (Grafana dashboard theo dõi memory theo giờ/ngày để thấy xu hướng tăng dần).
- **Cách fix**: luôn cleanup trong `useEffect` return function (React), dùng `AbortController` để cancel fetch khi unmount, dùng `WeakMap`/`WeakRef` khi cần cache theo object mà không muốn giữ nó sống cưỡng ép (WeakMap không ngăn GC thu hồi key khi không còn reference khác).

**Detailed answer (EN):**
- **Memory leak**: allocated memory that the garbage collector never reclaims even though it is no longer needed — because some **reference** (direct or indirect) still keeps it reachable. Over time, memory consumption climbs steadily without dropping, eventually causing an OOM crash or progressive slowdowns as GC continuously scans a larger heap.
- **Common frontend causes**:
  - Registering event listeners (`addEventListener`) without calling `removeEventListener` on unmount — the listener retains references to its closure and old DOM nodes.
  - Failing to clear `setInterval`/`setTimeout` with `clearInterval`/`clearTimeout` when a component or page unmounts.
  - Closures holding references to unnecessarily large objects (e.g., a callback retaining `this` from an unmounted component).
  - **Detached DOM nodes**: nodes removed from the DOM tree that are still referenced by JS code (e.g., stored in an array cache) — GC cannot reclaim them despite no longer being rendered.
- **Common Node.js causes**: unbounded global caches (a `Map` or object where every request inserts entries without eviction), closures in middleware retaining request/response objects longer than needed, or event emitters registering new listeners on every request without removing them (Node's `maxListeners` warning is a telltale sign).
- **Detection tools**:
  - Frontend: Chrome DevTools → Memory tab → take **heap snapshots** at two points in time (before and after repeating an action multiple times) and use the "Comparison" view to identify objects growing abnormally without being freed.
  - Node.js: run with `--inspect` and connect Chrome DevTools remotely, or use `clinic.js`/`heapdump` to capture periodic snapshots in production while monitoring RSS and heap usage over hours/days on a Grafana dashboard to spot an upward trend.
- **How to fix**: always clean up side effects in React's `useEffect` return function, use `AbortController` to cancel in-flight fetches on unmount, and use `WeakMap`/`WeakRef` when caching by object keys without forcing those objects to stay alive (`WeakMap` does not prevent GC from reclaiming a key once no other references exist).

**Follow-up:**

#### fu-1
**VI:** `WeakMap` khác `Map` thế nào, và tại sao `WeakMap` giúp tránh memory leak khi dùng làm cache hoặc gắn metadata theo object key?
**EN:** How does `WeakMap` differ from `Map`, and why does `WeakMap` help prevent memory leaks when caching or attaching metadata by object keys?

**Trả lời:**
- **Strong vs Weak reference**: `Map` giữ **strong reference** tới mọi key, nên dù object key đã bị xóa khỏi DOM hoặc không còn biến nào trỏ tới, nó vẫn bị giữ sống mãi trong `Map`; ngược lại `WeakMap` giữ **weak reference** — ngay khi không còn tham chiếu mạnh nào khác tới key, GC tự động thu hồi cả key lẫn value.
- **Ràng buộc thiết kế của `WeakMap`**: key bắt buộc phải là object (hoặc non-registered symbol), không chấp nhận primitive (`string`, `number`), và không có `.size`, `.clear()` hay vòng lặp duyệt phần tử — bởi thời điểm GC chạy là không xác định.
- **Ứng dụng thực tế chuẩn**: gắn metadata tạm cho DOM node, lưu private state theo class instance, hoặc memoize kết quả tính toán gắn với vòng đời của một object đầu vào mà không phải lo viết code cleanup thủ công.
- **Khi nào KHÔNG dùng `WeakMap`**: khi cần cache theo key dạng `string`/`id` (như userId, URL) — lúc này phải dùng bounded LRU cache với giới hạn số lượng phần tử và TTL.

**Answer (EN):**
- **Strong vs weak references**: `Map` holds **strong references** to its keys, keeping them alive indefinitely even after they are unreachable elsewhere; `WeakMap` holds **weak references**, allowing the garbage collector to automatically reclaim both key and value once no other strong references to the key exist.
- **Intentional API constraints**: `WeakMap` keys must be objects (or non-registered symbols), not primitives, and it intentionally omits iteration, `.size`, and `.clear()` because GC timing is non-deterministic.
- **Ideal use cases**: attaching transient metadata to DOM nodes, storing private per-instance state, or memoizing derived results tied to an object's lifetime without manual eviction logic.
- **When `WeakMap` is the wrong tool**: for string or ID-keyed caches (e.g., `userId` or API URLs), use a bounded LRU cache with explicit size caps and TTLs instead.

#### fu-2
**VI:** Trong React SPA, những nguyên nhân nào hay gây Detached DOM nodes và closure memory leak nhất — cách dùng Chrome DevTools Heap Snapshot để truy tìm chính xác?
**EN:** In a React SPA, what most commonly causes Detached DOM nodes and closure leaks — and how do you pinpoint them using Chrome DevTools Heap Snapshots?

**Trả lời:**
- **Thủ phạm phổ biến nhất**: quên gỡ listener trên `window`/`document`, quên `disconnect()` `ResizeObserver`/`IntersectionObserver`, bỏ sót `setInterval`, thư viện đồ họa/map bên thứ ba không gọi `.destroy()` trong cleanup của `useEffect`, và closure trong global store giữ chặt ref tới DOM node đã unmount.
- **Kỹ thuật 3 Snapshot (Three-Snapshot technique)**: chụp Snapshot 1 (trạng thái nền) → thực hiện thao tác nghi ngờ (mở/đóng modal hoặc chuyển trang qua lại) rồi bấm Collect Garbage → chụp Snapshot 2 → lặp lại thao tác 1 lần nữa và chụp Snapshot 3.
- **Đọc bảng Comparison & Retainers**: chuyển sang chế độ *Objects allocated between Snapshot 1 and Snapshot 2* (hoặc lọc từ khóa `Detached`) để tìm các object vẫn sống sót qua Snapshot 3; sau đó mở cây **Retainers** đi ngược từ dưới lên gốc GC root để chỉ đích danh biến/listener nào đang níu giữ nó.
- **Bẫy closure tinh vi trong V8**: các closure khai báo trong cùng 1 lexical scope dùng chung 1 Context object nội bộ — chỉ cần một closure nhỏ sống lâu (ví dụ callback đăng ký global) cũng có thể vô tình giữ sống luôn biến mảng/DOM khổng lồ vốn chỉ được dùng bởi một closure anh em cùng scope.

**Answer (EN):**
- **Most common culprits**: unremoved `window`/`document` event listeners, undisconnected `ResizeObserver`/`IntersectionObserver` instances, active `setInterval` timers, third-party chart/map widgets not `.destroy()`ed in `useEffect` cleanup, and long-lived subscription closures retaining unmounted DOM refs.
- **The Three-Snapshot technique**: capture Snapshot 1 (baseline), run the suspected flow (e.g., open/close a modal or toggle routes) and force GC, capture Snapshot 2, repeat once more, and capture Snapshot 3.
- **Tracing with Retainers**: inspect *Objects allocated between Snapshot 1 and Snapshot 2* that are still alive in Snapshot 3 (or filter for `Detached`), then walk the **Retainers** tree toward the GC root to identify the exact reference keeping the object alive.
- **Subtle V8 closure trap**: sibling closures declared in the same lexical scope share a single V8 Context object, so one long-lived callback can inadvertently retain a huge buffer or DOM node referenced only by another closure in that scope.

#### fu-3
**VI:** Trên Node.js production bị tăng dần RSS/heap (OOM crash sau vài giờ), bạn điều tra thế nào mà không làm downtime user?
**EN:** On a Node.js production service whose RSS/heap steadily climbs until it OOMs after a few hours, how do you investigate without causing downtime?

**Trả lời:**
- **Phân biệt JS Heap leak và Off-heap (Native) leak**: theo dõi `process.memoryUsage()` — nếu `heapUsed` tăng dần đều sau mỗi chu kỳ GC (đáy hình răng cưa đi lên) thì là leak ở JS; nếu `heapUsed` đi ngang nhưng `rss`/`external`/`arrayBuffers` tăng liên tục thì thủ phạm là `Buffer`, C++ addon hoặc phân mảnh allocator (glibc).
- **Thu thập profile an toàn không làm gián đoạn user**: ưu tiên bật **V8 Sampling Heap Profiler** (qua module `inspector` hoặc continuous profiler như Datadog/Pyroscope) vì overhead rất thấp và không gây stop-the-world pause như full heap snapshot.
- **Chụp Heap Snapshot trên 1 pod tách riêng**: khi cần snapshot đầy đủ, rút 1 pod bị leak ra khỏi Load Balancer rồi kích hoạt `--heapsnapshot-signal=SIGUSR2` hoặc `v8.writeHeapSnapshot()` (lưu ý snapshot làm dừng Event Loop vài giây và tốn bộ nhớ/đĩa gấp ~2 lần heap).
- **Phòng thủ và khoanh vùng nhanh**: đặt `--max-old-space-size` thấp hơn giới hạn RAM của container (khoảng 70–80%) để Node tự báo lỗi và ghi log/diagnostic report trước khi Linux OOM-killer giết ngầm pod; đối chiếu đường tăng RAM với lưu lượng từng endpoint để khoanh vùng route gây leak.

**Answer (EN):**
- **Distinguish JS heap leaks from native/off-heap leaks**: inspect `process.memoryUsage()` — a steadily rising `heapUsed` floor across GC cycles points to a JS leak, whereas flat `heapUsed` with climbing `rss`/`external`/`arrayBuffers` points to Buffers, native C++ addons, or allocator fragmentation.
- **Profile live without pausing traffic**: prefer V8's low-overhead **Sampling Heap Profiler** (via Node's `inspector` API or continuous profilers like Datadog/Pyroscope), which identifies allocation hotspots without stop-the-world freezes.
- **Isolate a single pod for full snapshots**: when a full heap snapshot is needed, cordon/remove one leaking pod from the load balancer first and trigger `--heapsnapshot-signal=SIGUSR2` or `v8.writeHeapSnapshot()` (since snapshotting pauses the event loop and requires ~2× heap overhead).
- **Defensive limits**: set `--max-old-space-size` below the container memory limit (~70–80%) so Node exits with actionable diagnostics instead of being silently terminated by the kernel OOM killer, and correlate memory slope against endpoint traffic.

#### fu-4
**VI:** Khi cần cache trong bộ nhớ ở Node.js, làm sao thiết kế cache không bao giờ leak memory và tránh bài toán cache stampede?
**EN:** When you need an in-memory cache in Node.js, how do you design it so it never leaks memory and avoids cache stampedes?

**Trả lời:**
- **Luôn đặt trần bộ nhớ bằng Bounded LRU Cache**: tuyệt đối không dùng object thuần hay `Map` không giới hạn; dùng thư viện như `lru-cache` cấu hình đủ `max` (số key), `maxSize` (ước lượng theo byte) và `ttl` để RAM luôn nằm trong ngưỡng cố định dưới mọi loại traffic.
- **Chỉ cache dữ liệu tối giản**: tránh lưu nguyên cả response lớn hay object chứa tham chiếu vòng vào cache — chỉ trích đúng trường cần dùng để giảm memory footprint và tránh giữ sống các buffer lớn.
- **Chống cache stampede (Single-Flight / Promise Coalescing)**: khi 1 hot key hết hạn đúng lúc có 100 request đồng thời, cache luôn **in-flight Promise** của lần gọi đầu tiên để 99 request còn lại dùng chung kết quả thay vì đánh sập DB; nhớ xóa ngay entry đó nếu Promise reject để không cache lỗi vĩnh viễn.
- **Biết giới hạn của in-memory cache**: mỗi pod Node có bộ nhớ riêng nên dữ liệu giữa các pod có thể lệch nhau trong thời gian TTL — chỉ dùng cho dữ liệu đọc nhiều, ít thay đổi hoặc TTL ngắn; khi cần đồng nhất toàn cụm hoặc dung lượng lớn, chuyển sang Redis.

**Answer (EN):**
- **Enforce strict bounds with an LRU cache**: never use a plain object or unbounded `Map`; use a bounded cache (e.g., `lru-cache`) configured with `max` entries, a `maxSize` byte budget, and a `ttl` so memory remains capped regardless of key cardinality.
- **Cache minimal payloads**: store only the projected fields you actually need rather than full raw responses or heavy Buffers, keeping heap pressure predictable.
- **Prevent cache stampedes (single-flight)**: when a hot key expires under concurrent traffic, cache the **in-flight Promise** so concurrent callers share a single DB/API fetch — and evict the key immediately on rejection so transient errors are never cached.
- **Respect per-process boundaries**: in-memory caches are local to each Node process, so keep TTLs short for mutable data or move to a shared store like Redis when cross-instance consistency or larger capacity is needed.

---

### fun-012
<!-- meta: level=senior; tags=system-design,microservices,architecture -->
**VI:** Giải thích sự khác nhau giữa Monolith và Microservices. Trade-off khi migrate từ Monolith sang Microservices?
**EN:** Explain Monolith vs Microservices architecture. What are the trade-offs when migrating from Monolith to Microservices?

**Trả lời chi tiết:**
- **Monolith**: toàn bộ app là 1 codebase/deployable unit duy nhất. Ưu điểm: dễ phát triển ban đầu (1 repo, 1 lần deploy, không lo network latency giữa các phần), dễ debug (stack trace xuyên suốt trong 1 process), transaction ACID xuyên suốt dễ dàng (cùng 1 DB). Nhược điểm: codebase lớn dần → build/test chậm, mọi thay đổi nhỏ phải deploy lại toàn bộ, 1 bug ở 1 module có thể crash toàn app, khó scale riêng phần nào đang bị nghẽn.
- **Microservices**: tách thành nhiều service độc lập, mỗi service có codebase/deploy/DB riêng (thường), giao tiếp qua network (REST/gRPC/message queue). Ưu điểm: scale độc lập từng service theo nhu cầu thực tế, team tự chủ (mỗi team own 1-vài service, chọn tech stack phù hợp), fault isolation tốt hơn (1 service down không nhất thiết sập toàn hệ thống nếu có circuit breaker/fallback). Nhược điểm: tăng độ phức tạp vận hành đáng kể — network latency giữa service, distributed transaction khó (phải dùng Saga pattern thay ACID xuyên service — xem `backend.md`), cần observability mạnh (distributed tracing, centralized logging) để debug 1 request đi qua nhiều service, DevOps overhead (CI/CD riêng từng service, service discovery, API gateway).
- **Khi nào nên giữ Monolith**: team nhỏ, sản phẩm giai đoạn đầu chưa rõ domain boundary, chưa có nhu cầu scale riêng phần — microservices quá sớm ("premature microservices") thường chỉ tạo thêm chi phí vận hành mà chưa thu được lợi ích tương xứng.
- **Chiến lược migrate phổ biài — Strangler Fig pattern**: không rewrite toàn bộ 1 lần (rủi ro cực cao), mà tách dần từng domain/feature ra service riêng, đặt 1 proxy/gateway phía trước để dần route traffic của phần đã tách sang service mới, phần chưa tách vẫn chạy ở monolith — monolith cũ dần "co lại" (bị "strangled") cho tới khi hết việc để tách.
- **Dấu hiệu nên tách 1 phần ra microservice**: phần đó có nhu cầu scale khác hẳn phần còn lại (ví dụ xử lý ảnh/video nặng CPU khác với phần CRUD thông thường), hoặc có team riêng muốn deploy độc lập với tốc độ khác, hoặc cần tech stack khác hẳn (ví dụ 1 service ML cần Python trong khi core app là Node.js).

**Detailed answer (EN):**
- **Monolith**: the entire application is a single codebase and deployable unit. Pros: fast initial development (one repo, one deployment, no inter-service network latency), easy debugging (end-to-end stack traces within a single process), and straightforward ACID transactions (one shared database). Cons: as the codebase grows, builds and tests slow down, minor changes require redeploying everything, a bug in one module can crash the whole app, and you cannot independently scale a single bottlenecked component.
- **Microservices**: split into independent services, usually each with its own codebase, deployment pipeline, and database, communicating over the network (REST/gRPC/message queues). Pros: scale each service independently to match demand, team autonomy (each team owns one or a few services and chooses its tech stack), and stronger fault isolation (one service failing doesn't have to bring down the whole system when circuit breakers/fallbacks are in place). Cons: significant operational complexity — inter-service network latency, difficult distributed transactions (requiring the Saga pattern instead of cross-service ACID — see `backend.md`), demanding observability needs (distributed tracing, centralized logging) to debug requests across services, and DevOps overhead (per-service CI/CD, service discovery, API gateway).
- **When to keep a Monolith**: small team, early-stage product where domain boundaries aren't yet clear, and no independent scaling bottlenecks — adopting microservices too early ("premature microservices") adds heavy operational overhead without delivering proportional benefits.
- **Common migration strategy — Strangler Fig pattern**: avoid rewriting everything at once (extremely high risk); instead, extract one domain/feature at a time into a dedicated service behind a proxy/gateway that gradually routes traffic for extracted areas to the new services while the rest stays in the monolith — slowly shrinking ("strangling") the old monolith until nothing is left to extract.
- **Signals to extract a microservice**: a component has drastically different scaling characteristics from the rest of the system (e.g., CPU-heavy image/video processing vs standard CRUD), a dedicated team needs independent deployment cadence, or a workload requires a completely different tech stack (e.g., a Python ML service alongside a Node.js core app).

**Follow-up:**

#### fu-1
**VI:** Nếu phải chọn giữa Monolith và Microservices cho một startup mới launch MVP, bạn chọn gì và tổ chức codebase thế nào để sau này tách dễ?
**EN:** If you had to choose between a Monolith and Microservices for a startup launching an MVP, what would you pick and how would you structure the codebase so splitting later is painless?

**Trả lời:**
- **Chọn Modular Monolith**: triển khai thành 1 đơn vị duy nhất giúp tốc độ phát triển nhanh nhất, debug/local dev đơn giản, tận dụng trọn vẹn ACID transaction trên 1 DB và không gánh chi phí vận hành distributed systems khi team còn nhỏ và domain chưa ổn định.
- **Ép ranh giới module chặt ngay từ ngày đầu**: tổ chức code theo domain/vertical slice (`orders/`, `billing/`, `users/`) với public API tường minh (`index.ts`), kết hợp lint rule (như `eslint-plugin-boundaries`) cấm module này import trực tiếp file nội bộ của module khác.
- **Tách ranh giới dữ liệu ở mức logic**: tránh viết SQL `JOIN` chéo bừa bãi giữa các bảng thuộc hai domain khác nhau — giao tiếp giữa các module qua internal service interface hoặc in-process domain events.
- **Tách thành microservice theo nhu cầu thực tế**: khi một module thực sự gặp điểm nghẽn scale riêng (ví dụ xử lý media, thanh toán) hoặc team phình to cần deploy độc lập, ranh giới có sẵn giúp bạn rút nó ra thành service riêng ít đau nhất.

**Answer (EN):**
- **Start with a Modular Monolith**: a single deployable unit maximizes delivery speed, simplifies local development and debugging, preserves single-DB ACID transactions, and avoids distributed-systems overhead while domain boundaries are still evolving.
- **Enforce strict internal module boundaries early**: structure code by domain (`orders/`, `billing/`, `users/`) behind explicit public module facades, backed by lint rules (e.g., `eslint-plugin-boundaries`) blocking cross-module internal imports.
- **Respect logical data ownership**: avoid ad-hoc cross-domain SQL joins across tables owned by different modules; communicate via typed internal interfaces or in-process domain events.
- **Extract only when justified**: once a specific domain hits distinct scaling, reliability, or team-autonomy bottlenecks, those clean internal seams make extracting it into a standalone microservice straightforward.

#### fu-2
**VI:** Khi tách sang Microservices mà mỗi service có database riêng, bạn xử lý transaction xuyên nhiều service thế nào (thay cho ACID transaction)?
**EN:** Once you move to Microservices with a database-per-service model, how do you handle transactions spanning multiple services without distributed ACID transactions?

**Trả lời:**
- **Tránh Two-Phase Commit (2PC) cho luồng lưu lượng cao**: 2PC giữ lock xuyên qua mạng, làm giảm mạnh availability và tạo coupling chặt giữa các service — chỉ phù hợp ở hệ thống đặc thù, hiếm dùng cho microservices web hiện đại.
- **Dùng Saga pattern**: chia giao dịch lớn thành chuỗi local transaction ở từng service; nếu bước sau thất bại, hệ thống chạy ngược các **compensating transactions** để hoàn tác trạng thái (ví dụ hoàn tiền nếu giữ kho thất bại).
- **Chọn Choreography hay Orchestration**: Choreography (các service tự phát và lắng nghe event) gọn nhẹ cho luồng đơn giản 2–3 bước nhưng khó nhìn toàn cảnh khi phức tạp; Orchestration (một điều phối trung tâm hoặc workflow engine như Temporal) rõ ràng, dễ theo dõi retry/timeout cho nghiệp vụ nhiều bước.
- **Kết hợp Transactional Outbox pattern**: ghi thay đổi dữ liệu nghiệp vụ và bản ghi event vào bảng `outbox` trong **cùng 1 local DB transaction**, sau đó một relay/CDC (như Debezium) đọc bảng `outbox` đẩy ra Kafka/RabbitMQ — đảm bảo không bao giờ xảy ra cảnh DB đã commit mà event bị mất.

**Answer (EN):**
- **Avoid Two-Phase Commit (2PC) on high-throughput paths**: holding locks across network boundaries hurts availability, adds latency, and tightly couples services.
- **Use the Saga pattern**: break a cross-service workflow into a sequence of local transactions where each step has a corresponding **compensating transaction** to undo prior effects on failure (e.g., refunding a charge if inventory reservation fails).
- **Choreography vs Orchestration**: event-driven Choreography stays lightweight for simple 2–3 step flows, whereas Orchestration (a dedicated coordinator or workflow engine like Temporal) gives clear visibility, retries, and timeout handling for complex multi-step business processes.
- **Pair with the Transactional Outbox pattern**: write business state and an outbox event row inside the **same local DB transaction**, then relay outbox rows to Kafka/RabbitMQ via a poller or CDC (e.g., Debezium) so state updates and published events never drift out of sync.

#### fu-3
**VI:** Những dấu hiệu nào cho thấy một hệ thống đã rơi vào bẫy "Distributed Monolith", và cách khắc phục là gì?
**EN:** What are the warning signs that a system has fallen into the "Distributed Monolith" trap, and how do you fix it?

**Trả lời:**
- **Triệu chứng kinh điển**: muốn release 1 tính năng nhỏ phải deploy đồng bộ 3–4 service cùng lúc theo đúng thứ tự; nhiều service cùng trỏ đọc/ghi trực tiếp vào chung các bảng database; và 1 request từ user kéo theo chuỗi gọi RPC đồng bộ dài khiến 1 service chậm làm sập dây chuyền toàn hệ thống.
- **Tệ nhất của cả hai thế giới**: bạn phải trả đủ chi phí của microservices (độ trễ mạng, partial failure, CI/CD và debug phức tạp) nhưng lại giữ nguyên mọi nỗi đau tight coupling của monolith.
- **Cách gỡ nút thắt**: lập lại quyền sở hữu dữ liệu rõ ràng (mỗi bảng chỉ có 1 service sở hữu), chuyển các tác vụ không cần phản hồi tức thì sang giao tiếp bất đồng bộ (event/queue), và áp dụng versioning/contract testing để các service deploy độc lập.
- **Dám gộp lại (consolidation)**: nếu hai microservice lúc nào cũng phải sửa và deploy chung nhau do tách sai ranh giới domain ban đầu, giải pháp Senior nhất đôi khi là **gộp chúng lại thành một service** thay vì cố vá thêm tầng trung gian.

**Answer (EN):**
- **Classic warning signs**: shipping a small feature requires coordinated lockstep deployments across multiple services, several services read/write the same database tables directly, and a single user request fans out through deep synchronous RPC chains prone to cascading failures.
- **The worst of both worlds**: you pay the full operational tax of distributed systems (network latency, partial failures, complex debugging) while keeping all the tight coupling of a tangled monolith.
- **How to unwind it**: restore strict data ownership (one service owns each table), decouple non-critical workflows with asynchronous events, and enforce backward-compatible API contracts so services can deploy independently.
- **Don't be afraid to merge services back**: if two services always change and deploy in tandem because the original boundary was drawn poorly, consolidating them is often cleaner than adding more abstraction layers.

#### fu-4
**VI:** Trong kiến trúc Microservices, bạn đảm bảo observability (tracing, logging, debugging 1 request đi qua nhiều service) như thế nào?
**EN:** In a Microservices architecture, how do you ensure observability (tracing, logging, and debugging a single request across multiple services)?

**Trả lời:**
- **Distributed Tracing xuyên suốt**: truyền ngữ cảnh trace chuẩn (W3C `traceparent` header qua OpenTelemetry) qua mọi lời gọi HTTP/gRPC và header của message queue, giúp dựng lại toàn bộ biểu đồ waterfall để thấy chính xác hop nào chậm hoặc lỗi.
- **Structured Logging gắn Correlation ID**: xuất log dạng JSON chuẩn hóa có sẵn `trace_id`, `span_id`, `service`, `request_id` và đẩy tập trung (Loki, Datadog, OpenSearch) để lọc ra toàn bộ dòng log của 1 request trên mọi service chỉ trong vài giây.
- **Chuẩn hóa Metrics (RED method)**: đo đồng nhất Rate, Errors, Duration theo từng endpoint/downstream dependency giúp phát hiện nhanh nút cổ chai p99 trước khi phải chui vào đọc từng log.
- **Kiểm soát chi phí bằng Sampling thông minh**: thay vì lưu 100% trace khi traffic lớn, kết hợp head-based sampling tỷ lệ thấp cho request bình thường với **tail-based sampling** giữ lại 100% trace bị lỗi hoặc có latency vượt ngưỡng.

**Answer (EN):**
- **End-to-end distributed tracing**: propagate standard trace context headers (W3C `traceparent` via OpenTelemetry) across every HTTP/gRPC hop and async message header so you can inspect a single waterfall trace across services.
- **Correlated structured logging**: emit structured JSON logs tagged with `trace_id`, `span_id`, `service`, and `request_id` into a centralized store (Loki, Datadog, OpenSearch) so engineers can filter an entire request lifecycle in seconds.
- **Standardized RED metrics**: track Rate, Errors, and Duration consistently per service and downstream dependency to pinpoint p99 bottlenecks and error sources quickly.
- **Smart trace sampling at scale**: combine low-percentage head-based sampling for healthy traffic with **tail-based sampling** that retains 100% of errored or high-latency traces, keeping observability bills manageable without losing critical debugging data.

---

### fun-013
<!-- meta: level=senior; tags=api-design,http,idempotency -->
**VI:** Idempotency là gì? Cho ví dụ API endpoint idempotent và không idempotent.
**EN:** What is idempotency? Give examples of idempotent vs non-idempotent API endpoints.

**Trả lời chi tiết:**
- Idempotent: gọi 1 operation **nhiều lần với cùng input** cho ra **cùng kết quả cuối** (trạng thái hệ thống sau N lần gọi giống như sau 1 lần gọi), không tạo thêm side-effect lặp lại mỗi lần gọi thêm.
- **GET**: idempotent theo định nghĩa HTTP — chỉ đọc, không thay đổi state, gọi bao nhiêu lần cũng không ảnh hưởng gì.
- **PUT**: idempotent vì nó **set** toàn bộ resource về 1 giá trị cố định — gọi `PUT /users/1 {name: "A"}` 5 lần, kết quả cuối vẫn là `name: "A"`, không có gì khác nhau giữa gọi 1 lần và 5 lần.
- **DELETE**: idempotent theo quy ước — gọi xóa resource đã không còn tồn tại (vì đã xóa ở lần gọi trước) vẫn nên trả về thành công (hoặc 404 nhưng không gây lỗi hệ thống) thay vì coi là lỗi nghiêm trọng — trạng thái cuối cùng (resource không tồn tại) giống nhau dù gọi 1 hay nhiều lần.
- **POST thường KHÔNG idempotent**: `POST /orders` tạo order mới — gọi 2 lần với cùng payload (ví dụ do user bấm nút submit 2 lần, hoặc do client tự động retry khi network timeout) sẽ tạo ra **2 order khác nhau** — đây là nguồn bug thực tế rất phổ biến (double charge trong thanh toán, double booking).
- **Giải pháp cho POST cần idempotent (ví dụ thanh toán)**: dùng **Idempotency Key** — client tự generate 1 unique key (UUID) cho mỗi "intent" thao tác, gửi kèm trong header (`Idempotency-Key`); server lưu lại key này cùng kết quả xử lý lần đầu, nếu nhận request với key đã thấy trước, trả lại **kết quả đã lưu** thay vì xử lý lại từ đầu (không tạo order/charge mới). Stripe API là ví dụ điển hình dùng pattern này.
- **PATCH**: tùy ngữ nghĩa — nếu PATCH set giá trị tuyệt đối (`{status: "active"}`) thì idempotent; nếu PATCH mang tính "tăng thêm" (`{balance: +10}`, increment) thì **không idempotent** vì gọi nhiều lần sẽ cộng dồn nhiều lần.

**Detailed answer (EN):**
- **Idempotent**: invoking an operation **multiple times with the same input** produces the **same final outcome** (the system state after N calls matches the state after 1 call), without causing repeated side effects on subsequent calls.
- **GET**: idempotent by HTTP definition — read-only with no state mutation, so calling it repeatedly has no side effects.
- **PUT**: idempotent because it **sets** the entire resource to a fixed representation — calling `PUT /users/1 {name: "A"}` five times leaves the resource with `name: "A"`, identical to calling it once.
- **DELETE**: idempotent by convention — deleting a resource that no longer exists (already deleted by an earlier call) should still return cleanly (or 404 without causing a system error) rather than failing as a critical error, since the final state (resource absent) is the same after 1 or multiple calls.
- **POST is usually NOT idempotent**: `POST /orders` creates a new order — calling it twice with the same payload (e.g., a user double-clicking submit, or a client auto-retrying after a network timeout) creates **two distinct orders** — a very common real-world bug leading to double charges in payments or double bookings.
- **Making POST idempotent (e.g., payments)**: use an **Idempotency Key** — the client generates a unique key (UUID) per user "intent" and sends it in a header (`Idempotency-Key`); the server stores that key alongside the initial processing result, and if another request arrives with a previously seen key, it returns the **stored result** instead of re-running the operation (avoiding duplicate orders/charges). Stripe's API is the canonical example of this pattern.
- **PATCH**: depends on semantics — if PATCH sets an absolute value (`{status: "active"}`), it is idempotent; if PATCH applies a relative delta (`{balance: +10}` increment), it is **not idempotent** because repeated calls accumulate the increment.

**Follow-up:**

#### fu-1
**VI:** Khi network timeout xảy ra sau khi client gửi `POST` nhưng chưa nhận response, client có nên tự động retry không — và server cần cài đặt `Idempotency-Key` thế nào cho an toàn?
**EN:** When a network timeout occurs after a client sends a `POST` request without receiving a response, should the client auto-retry — and how should the server implement `Idempotency-Key` safely?

**Trả lời:**
- **Chỉ auto-retry `POST` khi có `Idempotency-Key` cố định**: nếu không có key, retry `POST` sau timeout cực kỳ nguy hiểm vì client không thể biết request đầu đã commit thành công ở server hay chưa trước khi đường truyền bị đứt — dễ gây trừ tiền hoặc tạo đơn hàng 2 lần.
- **Lưu key trong cùng DB transaction**: server gắn ràng buộc `UNIQUE(user_id, idempotency_key)` trong chính transaction ghi dữ liệu nghiệp vụ, kèm lưu lại HTTP status và response body để khi client retry thì trả lại y nguyên kết quả cũ.
- **Kiểm tra fingerprint (hash) của payload**: nếu client dùng lại cùng `Idempotency-Key` nhưng gửi payload khác (ví dụ đổi số tiền từ 100k sang 200k), server phải từ chối ngay với `409 Conflict` hoặc `422` để ngăn bug phía client.
- **TTL và chiến lược retry**: đặt thời hạn lưu key hợp lý (thường 24 giờ, tùy nghiệp vụ) để bảng idempotency không phình vô hạn, và phía client luôn retry với exponential backoff + jitter (chỉ retry cho lỗi mạng/5xx/429, không retry cho 4xx logic).

**Answer (EN):**
- **Only auto-retry `POST` with a fixed `Idempotency-Key`**: without one, retrying after a timeout is unsafe because the client cannot tell whether the server already committed the first request before the response was lost, risking duplicate orders or double charges.
- **Persist the key atomically**: store `(user_id, idempotency_key)` with a `UNIQUE` constraint inside the same database transaction as the business write, saving the response status and body so retries replay the exact original outcome.
- **Validate a payload fingerprint (hash)**: if a client reuses the same key with a different request body (e.g., a different payment amount), reject it with `409 Conflict` or `422` to catch client bugs early.
- **Expiration and client backoff**: expire stored keys after a sensible TTL (e.g., 24 hours) to bound storage growth, and use exponential backoff with jitter on client retries (retrying only network/5xx/429 errors, never 4xx validation errors).

#### fu-2
**VI:** Chuyện gì xảy ra nếu 2 request giống hệt nhau có cùng `Idempotency-Key` đến server *cùng lúc* (race condition, ví dụ user double-click hoặc retry quá sớm)?
**EN:** What happens if two identical requests with the same `Idempotency-Key` hit the server *concurrently* (race condition from double-clicking or an eager retry)?

**Trả lời:**
- **Lỗi kinh điển của luồng check-then-act**: nếu server làm ngây thơ kiểu `SELECT` kiểm tra key chưa có → xử lý thanh toán → `INSERT` key, thì 2 request đến song song sẽ cùng vượt qua bước `SELECT` và thực thi tác vụ 2 lần.
- **Khóa key nguyên tử trước khi xử lý**: chèn trước bản ghi key với trạng thái `IN_PROGRESS` bằng lệnh nguyên tử (`INSERT ... ON CONFLICT DO NOTHING` trong DB hoặc `SET NX EX` trong Redis) rồi mới chạy logic tạo side effect.
- **Xử lý request đến sau khi key đang `IN_PROGRESS`**: trả về `409 Conflict` (hoặc `425 Too Early` kèm `Retry-After`) để client thử lại sau vài trăm ms — hoặc chờ ngắn rồi đọc kết quả đã hoàn tất — tuyệt đối không chạy song song thêm lần nữa.
- **Phục hồi khi request đầu crash giữa chừng**: nếu lỗi xảy ra chắc chắn *trước* khi gọi bên thứ ba thì giải phóng/xóa bản ghi `IN_PROGRESS`; nếu crash *trong lúc* gọi cổng thanh toán, cần cơ chế đối soát trạng thái (reconciliation) và truyền tiếp idempotency key xuống chính API của cổng thanh toán (như Stripe).

**Answer (EN):**
- **Why naive check-then-act fails**: doing `SELECT` to check if the key exists -> executing the side effect -> `INSERT`ing the key leaves a wide race window where two concurrent requests both pass the check and execute twice.
- **Claim the key atomically first**: insert a row with status `IN_PROGRESS` via an atomic `INSERT ... ON CONFLICT DO NOTHING` (or a Redis `SET NX` lock with TTL) *before* executing any side effects.
- **Responding to the concurrent duplicate**: when the second request sees `IN_PROGRESS`, return `409 Conflict` (or `425 Too Early` with `Retry-After`) — or briefly wait for completion — rather than running the operation again.
- **Handling mid-flight crashes**: release the `IN_PROGRESS` lock if failure occurs strictly before external side effects; if a crash happens during an external call (like charging a card), pass a deterministic idempotency key downstream (e.g., Stripe's `Idempotency-Key`) and reconcile status before retrying.

#### fu-3
**VI:** Idempotency trong message queue/webhook (như Kafka, SQS, Stripe webhook) khác gì so với REST API?
**EN:** How does idempotency in message queues and webhooks (e.g., Kafka, SQS, Stripe webhooks) differ from REST APIs?

**Trả lời:**
- **At-least-once delivery là mặc định**: hầu hết message broker (SQS, Kafka consumer sau rebalance) và webhook provider đều có thể gửi lặp lại cùng một event hoặc gửi sai thứ tự — consumer *bắt buộc* phải idempotent ngay từ thiết kế.
- **Deduplicate bằng `event_id` hoặc khóa tự nhiên**: thay vì HTTP header do client tạo, lưu `event_id`/`message_id` (hoặc khóa nghiệp vụ như `order_id + step`) vào bảng `processed_events` có `UNIQUE` constraint trong **cùng transaction** với thao tác cập nhật dữ liệu chính.
- **Xử lý event đến sai thứ tự (out-of-order)**: kiểm tra version/timestamp tăng dần hoặc ràng buộc state machine (ví dụ bỏ qua event `order.paid` cũ nếu đơn đã chuyển sang `order.refunded`) để bản tin đến trễ không ghi đè lùi trạng thái mới.
- **Cẩn trọng với side effect ngoài DB**: việc gửi email hay gọi API đối tác không nằm trong DB transaction — hãy tách thành step riêng có kiểm tra trạng thái hoặc gửi kèm idempotency key xác định xuống hệ thống đích để retry không gửi 2 email cho khách.

**Answer (EN):**
- **At-least-once delivery is the norm**: production queues (SQS, Kafka during rebalances) and webhook senders routinely deliver duplicate or out-of-order messages, so consumers must treat idempotency as a core requirement.
- **Deduplicate with `event_id` or natural keys**: record the immutable `event_id`/`message_id` (or business key like `order_id + transition`) in a `processed_events` table with a `UNIQUE` constraint inside the **same DB transaction** as the domain state change.
- **Guard against out-of-order delivery**: use monotonic version numbers, timestamps, or state-machine guards (e.g., ignore a late `order.created` event if the order is already `shipped`) so stale messages cannot regress newer state.
- **Isolate non-transactional side effects**: sending emails or invoking third-party APIs cannot participate in your DB transaction — isolate them into dedicated idempotent jobs or pass deterministic idempotency keys downstream so retries don't duplicate customer notifications.

---

### fun-014
<!-- meta: level=senior; tags=soft-skills,leadership,refactoring -->
**VI:** Giải thích khái niệm "Technical Debt". Làm sao bạn thuyết phục team/PM dành thời gian refactor?
**EN:** Explain "Technical Debt". How do you convince your team/PM to allocate time for refactoring?

**Trả lời chi tiết:**
- Technical debt: phép ẩn dụ cho việc chọn giải pháp nhanh/tạm (hard-code, copy-paste logic, bỏ qua test, thiết kế chưa tối ưu) để kịp deadline — giống "vay nợ" để đi nhanh hơn ngay lúc đó, nhưng phải "trả lãi" dần về sau dưới dạng: thời gian fix bug lặp lại, thời gian onboard dev mới chậm hơn vì code khó hiểu, velocity của team giảm dần vì mỗi feature mới đụng vào code debt đều mất thêm thời gian "dọn đường" trước.
- **Không phải mọi technical debt đều xấu** — đôi khi chọn giải pháp tạm có chủ đích (biết rõ đang đánh đổi) để kịp validate ý tưởng/launch MVP là quyết định đúng đắn; vấn đề là debt **không được ghi nhận và không có kế hoạch trả**, âm thầm tích lũy tới mức không kiểm soát được.
- **Cách thuyết phục team/PM bằng data, không chỉ cảm tính**:
  - Đo lường cụ thể: thời gian trung bình để fix 1 bug ở module đó so với module khác, số lần cùng 1 loại bug lặp lại, thời gian onboard dev mới vào module đó, số dòng code bị duplicate (có thể dùng tool phân tích như SonarQube để ra số liệu cụ thể: code smell, duplication %, cyclomatic complexity).
  - Gắn với rủi ro kinh doanh cụ thể: "module thanh toán hiện tại không có test, mỗi lần sửa có 30% khả năng regression dựa trên lịch sử 3 tháng qua" dễ thuyết phục hơn "code này tệ".
  - Đề xuất refactor **nhỏ, gắn kèm feature đang làm** (Boy Scout Rule — "luôn để code sạch hơn một chút so với khi bạn thấy nó") thay vì xin nguyên 1 "refactor sprint" lớn — ít rủi ro bị từ chối vì không cần PM đánh đổi hẳn 1 sprint không ra feature mới.
  - Với debt lớn cần thời gian riêng: ước lượng rõ chi phí **nếu không làm** (ví dụ "nếu không refactor, feature X dự kiến mất gấp đôi thời gian vì phải viết thêm workaround") để PM so sánh trade-off bằng con số thực tế, không phải cảm tính "code xấu".

**Detailed answer (EN):**
- **Technical debt**: a metaphor for choosing a quick/temporary shortcut (hard-coding, copy-pasted logic, skipping tests, suboptimal design) to meet a deadline — like "borrowing" to move faster today while paying ongoing "interest" later in the form of recurring bug fixes, slower onboarding for new engineers due to hard-to-understand code, and declining team velocity as every new feature touching indebted code requires clearing away friction first.
- **Not all technical debt is bad**: intentionally taking a known shortcut (with clear awareness of the trade-off) to validate an idea or launch an MVP on time can be the right call; the real danger is **untracked debt with no repayment plan**, quietly compounding until it becomes unmanageable.
- **How to convince your team/PM with data rather than gut feeling**:
  - Measure concretely: average time to fix a bug in that module vs others, how often the same bug class recurs, onboarding time for new developers in that area, and duplication/complexity counts (using static analysis tools like SonarQube for code smells, duplication %, and cyclomatic complexity).
  - Tie it to concrete business risk: "Our payment module has no tests, and over the past 3 months 30% of changes caused regressions" is far more persuasive than "this code is bad."
  - Propose **small, incremental refactors bundled with active feature work** (the Boy Scout Rule — "always leave the code a little cleaner than you found it") rather than asking for a dedicated "refactor sprint" — much less likely to be rejected because PMs don't have to trade away an entire sprint of feature output.
  - For major debt that genuinely needs dedicated time: quantify the **cost of not refactoring** (e.g., "without refactoring, feature X will take twice as long because we have to build workarounds") so PMs can weigh the trade-off using real numbers rather than subjective complaints about "ugly code."

**Follow-up:**

#### fu-1
**VI:** Khi nhiều module cùng có technical debt, bạn ưu tiên refactor module nào trước?
**EN:** When multiple modules carry technical debt, how do you prioritize which one to refactor first?

**Trả lời:**
- **Dùng ma trận Churn × Complexity/Risk (Hotspot analysis)**: kết hợp lịch sử `git log` (file/module nào bị sửa nhiều nhất trong 3–6 tháng gần đây) với chỉ số rủi ro (tần suất bug lặp lại, thời gian review/merge dài, test hay vỡ) để tìm đúng điểm nóng.
- **Bám sát Product Roadmap**: ưu tiên refactor những module mà các tính năng sắp tới trong 1–2 quý tới chắc chắn sẽ đụng vào — lúc này ROI rõ rệt nhất và rất dễ thuyết phục PM vì refactor trực tiếp mở khóa tốc độ giao hàng.
- **Chấp nhận sống chung với debt ở vùng "đóng băng"**: những module cũ, code xấu nhưng chạy ổn định và gần như không ai đụng tới nên để sau cùng — tốn sprint đi dọn đẹp vùng ít thay đổi mang lại giá trị kinh doanh gần như bằng 0.
- **Ưu tiên cao cho debt mang rủi ro hệ thống**: các khoản nợ có hạn chót cứng như framework/Node runtime hết vòng đời bảo mật (EOL), lỗ hổng security, hoặc nút cổ chai scale sắp chạm trần cần được đẩy lên trước nợ thẩm mỹ code.

**Answer (EN):**
- **Apply a Churn × Complexity/Risk matrix (hotspot analysis)**: cross-reference `git log` change frequency over the last 3–6 months against risk signals (recurring incidents, slow PR cycle times, flaky tests) to pinpoint true bottlenecks.
- **Align with the product roadmap**: prioritize debt in modules that upcoming Q1/Q2 features will heavily modify — this maximizes ROI and makes the business case obvious to PMs.
- **Leave stable, untouched legacy alone**: messy code in a rarely modified, reliable module has low refactoring ROI; resist spending sprint capacity polishing code that isn't slowing anyone down.
- **Escalate cliff-risk debt**: elevate time-bound systemic risks — EOL runtimes/frameworks, security exposures, or looming database scaling limits — ahead of purely cosmetic code-quality debt.

#### fu-2
**VI:** Làm sao bạn refactor một module legacy phức tạp, thiếu unit test mà không gây regression cho production?
**EN:** How do you safely refactor a complex legacy module with weak test coverage without introducing production regressions?

**Trả lời:**
- **Viết Characterization Tests trước khi chạm vào cấu trúc**: xây bộ integration/E2E hoặc golden-master test khóa chặt toàn bộ hành vi hiện tại (kể cả những quirk đang chạy trên prod) để làm lưới an toàn xác nhận refactor không làm đổi kết quả đầu ra.
- **Refactor từng lát cắt nhỏ (Incremental / Strangler Fig)**: chia thành nhiều PR nhỏ giữ nguyên hành vi thay vì "big-bang rewrite" tách nhánh hàng tháng trời — mỗi PR đều dễ review, dễ merge và dễ revert nếu có sự cố.
- **Shadow / Dark Launching cho logic nhạy cảm**: với nghiệp vụ phức tạp (tính giá, phân quyền, tìm kiếm), chạy song song code cũ và code mới trên traffic thật (như pattern của thư viện Scientist), vẫn trả kết quả cũ cho user nhưng log lại mọi khác biệt (diff) cho tới khi sai lệch về 0 rồi mới chuyển hẳn.
- **Bọc sau Feature Flag kèm observability**: bật dần code mới theo phần trăm user hoặc nhóm nội bộ trước, giám sát error rate/latency để có thể tắt cờ rollback tức thì mà không cần redeploy.

**Answer (EN):**
- **Lock down behavior with characterization tests first**: before restructuring internals, add high-level integration/E2E or golden-master tests capturing current observable outputs (quirks and all) to build a trustworthy safety net.
- **Refactor incrementally in behavior-preserving PRs**: apply Strangler Fig / small-step refactors rather than a weeks-long big-bang rewrite — keeping diffs reviewable, continuously integrated, and cheap to revert.
- **Use dark launching / shadow comparisons for high-risk logic**: for critical paths (pricing, permissions, ranking), execute old and new implementations side by side on live traffic, serve the old result while logging diffs, and switch over only once discrepancies hit zero.
- **Gate behind a feature flag with telemetry**: roll out the refactored path gradually (internal users -> canary slice -> 100%) so you can flip back instantly without a deployment if an unexpected edge case surfaces.

#### fu-3
**VI:** Làm sao ngăn technical debt âm thầm tích tụ trở lại sau khi team đã tốn công refactor?
**EN:** How do you prevent technical debt from silently creeping back in after the team invests in refactoring?

**Trả lời:**
- **Tự động hóa rào chắn trong CI**: biến các tiêu chuẩn vừa refactor thành kiểm tra tự động (TypeScript strict mode, ESLint boundary/complexity rules, bundle-size budget, coverage check cho file thay đổi) để lỗi thiết kế bị chặn ở PR chứ không phụ thuộc trí nhớ reviewer.
- **Ghi lại quyết định bằng ADR và tạo "paved road"**: viết Architecture Decision Record ngắn gọn giải thích *vì sao* chọn kiến trúc mới, đồng thời cung cấp template/helper chuẩn để cách làm đúng trở thành cách làm *dễ nhất* cho thành viên mới.
- **Duy trì nhịp trả nợ đều đặn thay vì chờ khủng hoảng**: thỏa thuận với PM dành đều 15–20% năng lực sprint (hoặc áp dụng Boy Scout Rule + ticket debt gắn với chỉ số kinh doanh) thay vì gom nhiều năm rồi xin cả tháng "dừng feature để refactor".
- **Thống nhất tiêu chí Code Review**: tập trung review vào ranh giới module, tính dễ test và độ đơn giản thay vì chỉ bắt lỗi style (để linter lo), giúp cả team chia sẻ cùng một chuẩn chất lượng.

**Answer (EN):**
- **Automate guardrails in CI**: codify the refactored standards into automated checks (TypeScript strictness, ESLint boundary/architecture rules, bundle-size budgets, diff test coverage) so regressions are blocked automatically instead of relying on reviewer memory.
- **Document ADRs and build a paved road**: capture the *why* in lightweight Architecture Decision Records and provide clean templates/utilities so following the new pattern is the path of least resistance.
- **Make debt paydown a steady habit**: negotiate a continuous 15–20% engineering-health allocation (or pair the Boy Scout Rule with impact-linked debt tickets) rather than letting debt pile up until a painful feature freeze is required.
- **Align code-review standards**: let formatters and linters enforce style while human reviews focus on module boundaries, testability, and simplicity — building shared ownership across the team.
