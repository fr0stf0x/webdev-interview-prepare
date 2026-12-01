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

**Câu hỏi follow-up thường gặp:** "Nếu JS single-threaded, `fetch`/HTTP request được xử lý background bằng cách nào — có dùng thread pool không?" (Trả lời: không, network I/O trên most platform dùng non-blocking socket + epoll/kqueue ở OS level, không cần thread riêng như file I/O — khác với `fs` operations vốn là blocking syscall nên mới cần đẩy ra thread pool).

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

**Câu hỏi follow-up thường gặp:** "SOLID có áp dụng được hết cho functional programming/React hooks không, hay chỉ dành cho OOP?" (Trả lời: nguyên lý vẫn áp dụng được ở mức tinh thần — SRP cho custom hook, OCP cho composable component, DIP cho dependency injection qua Context/props — chỉ khác là không có class/interface cứng như Java/C#).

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

**Câu hỏi follow-up thường gặp:** "Gặp conflict giữa chừng khi rebase, xử lý thế nào — khác gì conflict khi merge?" (Trả lời: rebase conflict xảy ra theo từng commit một, phải resolve rồi `git rebase --continue` lặp lại cho mỗi commit — có thể conflict nhiều lần nếu nhiều commit đụng cùng chỗ, trong khi merge conflict chỉ xảy ra 1 lần tổng hợp ở cuối).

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

**Câu hỏi follow-up thường gặp:** "Vì sao Redux Toolkit lại khuyến khích dùng `createSlice` thay vì tự viết reducer/action — pattern nào ẩn sau đó?" (Trả lời: đó là Factory pattern tạo sẵn action creators + reducer theo convention, giảm boilerplate, kết hợp với Immer để immutable update trông như mutable).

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

**Câu hỏi follow-up thường gặp:** "Làm sao biết khi nào cần rollback tự động — dựa vào metric nào?" (Trả lời: error rate tăng vượt threshold, latency p95/p99 tăng bất thường, hoặc health check endpoint fail liên tục — thường tích hợp với APM/monitoring như Datadog/Prometheus để trigger rollback tự động trong pipeline).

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

**Câu hỏi follow-up thường gặp:** "Tại sao database không dùng HashMap làm index chính nếu nó O(1) nhanh hơn B-Tree O(log n)?" (Trả lời: HashMap không hỗ trợ range scan/`ORDER BY`/`BETWEEN` hiệu quả vì không có thứ tự, và B-Tree tối ưu cho disk I/O — mỗi node B-Tree chứa nhiều key vừa 1 block đĩa, giảm số lần đọc đĩa so với cấu trúc khác).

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

**Câu hỏi follow-up thường gặp:** "HOC (Higher-Order Component) có phải composition không, và nó khác custom hook thế nào?" (Trả lời: HOC là 1 dạng composition — hàm nhận component, trả về component mới bọc thêm logic — nhưng gây "wrapper hell" khi lồng nhiều HOC và khó trace props từ đâu ra; custom hook composition sạch hơn vì không tạo thêm layer component trong tree, chỉ share logic thuần).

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

**Câu hỏi follow-up thường gặp:** "Eventual consistency là gì, và làm sao UI xử lý khi data chưa kịp đồng bộ (ví dụ user vừa update profile, load lại thấy data cũ)?" (Trả lời: eventual consistency nghĩa là nếu không có update mới, cuối cùng tất cả replica sẽ đồng bộ về cùng giá trị, nhưng không đảm bảo *khi nào*; UI có thể xử lý bằng optimistic update — tự cập nhật UI ngay với data user vừa gửi, không chờ server xác nhận lại).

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

**Câu hỏi follow-up thường gặp:** "Nếu `git revert` 1 merge commit, có gì đặc biệt cần lưu ý?" (Trả lời: revert merge commit cần chỉ định `-m <parent-number>` vì merge commit có 2 parent, Git không tự biết revert theo hướng nào; và nếu sau đó muốn merge lại đúng nhánh đó, cần revert luôn cái revert trước — dễ gây nhầm lẫn nên thường tránh revert merge commit nếu có thể).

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

**Câu hỏi follow-up thường gặp:** "Health check của load balancer hoạt động thế nào, và health check sai có thể gây ra outage ra sao?" (Trả lời: LB gọi định kỳ 1 endpoint như `/health`, nếu fail liên tục N lần thì đánh dấu server "unhealthy" và ngừng route traffic vào; nếu health check endpoint kiểm tra sai thứ — ví dụ chỉ check process còn sống mà không check được kết nối DB — LB vẫn route traffic vào server thực chất đang lỗi, gây user thấy 500 error dù LB "tưởng" server khỏe).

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

**Câu hỏi follow-up thường gặp:** "WeakMap khác Map thế nào, và tại sao WeakMap giúp tránh memory leak khi dùng làm cache theo object key?" (Trả lời: `Map` giữ **strong reference** tới key, nên dù key object không còn dùng ở đâu khác, nó vẫn sống mãi trong Map; `WeakMap` giữ **weak reference**, cho phép GC thu hồi key/value nếu key không còn reference nào khác ngoài WeakMap — phù hợp để gắn metadata tạm cho object mà không ngăn nó bị dọn rác).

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

**Câu hỏi follow-up thường gặp:** "Nếu phải chọn giữa Monolith và Microservices cho 1 startup mới launch MVP, bạn chọn gì và vì sao?" (Trả lời hợp lý: thường chọn Monolith (hoặc "modular monolith" — tách module rõ ràng trong 1 codebase nhưng chưa deploy riêng) để tốc độ phát triển nhanh, ít overhead vận hành khi team còn nhỏ và chưa biết chắc domain boundary cuối cùng; tách ra microservices sau khi đã rõ phần nào cần scale riêng).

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

**Câu hỏi follow-up thường gặp:** "Network timeout xảy ra sau khi client gửi POST nhưng chưa nhận response — client có nên tự động retry không, và làm sao tránh tạo duplicate?" (Trả lời: nên retry kèm Idempotency Key cố định cho đúng "intent" đó; nếu không có idempotency key, retry POST không an toàn vì không biết request đầu đã thực sự thành công ở server hay chưa trước khi response bị mất).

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

**Câu hỏi follow-up thường gặp:** "Bạn ưu tiên refactor module nào trước nếu có nhiều module đều có technical debt?" (Trả lời hợp lý: ưu tiên theo ma trận "tần suất thay đổi" x "mức độ rủi ro/khó" — module hay bị sửa đổi (feature mới liên tục đụng vào) VÀ khó sửa an toàn (nhiều bug lặp lại, ít test) nên refactor trước; module ít đụng tới dù code xấu có thể để sau vì ROI của việc refactor thấp).
