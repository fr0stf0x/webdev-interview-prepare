---
title: Backend
slug: backend
kind: interview
order: 3
description: Node.js, API design, auth, microservices
updated: 2026-12-01
---

# 3. Backend (Node.js, API Design, Auth, Microservices)

> Câu trả lời ở mức Senior: phân tích sâu, trade-off, ví dụ code, và câu hỏi follow-up interviewer hay hỏi tiếp.

### be-001
<!-- meta: level=senior; tags=nodejs,event-loop,libuv -->
**VI:** Giải thích Event Loop của Node.js — khác gì event loop trong browser? Các phase chính (timers, poll, check...) hoạt động thế nào?
**EN:** Explain Node.js's Event Loop — how does it differ from the browser's? What do the main phases (timers, poll, check...) do?

**Trả lời chi tiết:**
- Node.js dùng **libuv** để triển khai event loop, chia thành nhiều **phase** chạy tuần tự theo vòng lặp, khác với mô hình đơn giản "microtask vs macrotask" của browser:
  1. **Timers**: chạy callback của `setTimeout`/`setInterval` đã đến hạn.
  2. **Pending callbacks**: 1 số callback I/O được deferred từ vòng trước.
  3. **Poll**: chạy callback I/O đã hoàn thành (đọc file, network) — đây là phase quan trọng nhất, event loop sẽ **chờ ở đây** nếu không còn gì khác để làm (tới khi có timer sắp đến hạn).
  4. **Check**: chạy callback của `setImmediate()` — luôn chạy ngay sau phase poll, trước khi quay lại timers.
  5. **Close callbacks**: xử lý event `close` (ví dụ socket đóng).
  - Giữa **mỗi phase** (và sau mỗi callback), toàn bộ **microtask queue** (`Promise.then`, và đặc biệt `process.nextTick` chạy trước Promise) được xử lý hết trước khi chuyển qua bước tiếp theo — khác biệt rõ với browser (browser chỉ có 1 microtask checkpoint sau mỗi task, không có nhiều phase như libuv).
- **`setImmediate` vs `setTimeout(fn, 0)`**: trong I/O callback, `setImmediate` luôn chạy **trước** `setTimeout(fn, 0)` vì check phase nằm ngay sau poll phase (nơi I/O callback đang chạy); nhưng ở top-level (ngoài I/O callback) thứ tự giữa 2 cái này **không được đảm bảo**, phụ thuộc vào performance của process lúc đó.
- **`process.nextTick` có mức ưu tiên cao nhất**: chạy ngay sau operation hiện tại, trước cả Promise microtask khác và trước khi chuyển sang phase tiếp theo — dùng nội bộ nhiều trong Node core (ví dụ đảm bảo callback của EventEmitter luôn chạy bất đồng bộ dù data đã có sẵn, để API nhất quán), lạm dụng trong app code dễ gây "nextTick starvation" (block event loop nếu đệ quy liên tục).
- **I/O nặng (file system, DNS, 1 số crypto)** được libuv đẩy ra **thread pool riêng** (mặc định 4 thread, chỉnh qua `UV_THREADPOOL_SIZE`) vì chúng là blocking syscall ở OS level — khác với network socket (dùng non-blocking I/O qua epoll/kqueue trực tiếp, không cần thread pool).

**Câu hỏi follow-up thường gặp:** "1 CPU-bound task (ví dụ parse JSON rất lớn, tính toán nặng) chạy trong request handler sẽ ảnh hưởng gì tới các request khác?" (Trả lời: nó **block toàn bộ event loop** — vì JS chỉ có 1 thread chạy code, mọi request khác đang chờ xử lý đều bị đứng cho tới khi task CPU-bound đó chạy xong; giải pháp: đẩy ra Worker Thread, child process riêng, hoặc chia nhỏ task thành chunk xử lý qua nhiều tick của event loop).

---

### be-002
<!-- meta: level=senior; tags=nodejs,express,error-handling -->
**VI:** Middleware trong Express hoạt động thế nào? Viết 1 middleware xử lý lỗi tập trung (error handling) đúng chuẩn.
**EN:** How does Express middleware work? Write a proper centralized error-handling middleware.

**Trả lời chi tiết:**
- Middleware là hàm `(req, res, next) => {}` được xếp thành 1 **chain tuần tự** — mỗi middleware có thể: xử lý rồi gọi `next()` để chuyển tiếp middleware kế tiếp, kết thúc response trực tiếp (`res.send()`), hoặc gọi `next(err)` để nhảy thẳng tới **error-handling middleware** gần nhất, bỏ qua mọi middleware thường còn lại giữa đường.
- **Error-handling middleware** nhận diện bởi có **4 argument** `(err, req, res, next)` — Express tự biết đây là middleware xử lý lỗi dựa vào arity này, và nó phải được khai báo **sau cùng** (sau mọi route/middleware khác) để bắt được lỗi từ toàn bộ app.
  ```js
  app.use((err, req, res, next) => {
    console.error(err.stack);
    const status = err.statusCode || 500;
    res.status(status).json({
      error: { message: err.isOperational ? err.message : 'Internal Server Error' }
    });
  });
  ```
  Lưu ý quan trọng: **không trả nguyên `err.message`/stack trace cho client** nếu lỗi không phải "operational error" đã biết trước (ví dụ lỗi validate) — tránh leak thông tin nội bộ (đường dẫn file, cấu trúc DB) ra ngoài; nên phân loại lỗi: `isOperational: true` (lỗi dự kiến, message an toàn để show) vs lỗi hệ thống bất ngờ (chỉ log, trả message chung).
- **Vấn đề hay gặp: lỗi trong async middleware không tự nhảy vào error handler** — nếu 1 middleware là `async function` và bên trong `throw` hoặc Promise reject mà **không `try/catch` rồi gọi `next(err)`**, Express (bản cũ, trước khi hỗ trợ native) sẽ **không bắt được lỗi đó**, request sẽ bị treo hoặc crash process (unhandled rejection).
  ```js
  // Sai — lỗi async không được Express tự bắt (ở Express 4 cũ)
  app.get('/user/:id', async (req, res) => {
    const user = await db.findUser(req.params.id); // nếu throw, Express không biết
    res.json(user);
  });
  // Đúng — wrap bằng try/catch + next(err), hoặc dùng helper wrapAsync
  const wrapAsync = fn => (req, res, next) => fn(req, res, next).catch(next);
  app.get('/user/:id', wrapAsync(async (req, res) => {
    const user = await db.findUser(req.params.id);
    res.json(user);
  }));
  ```
- **Thứ tự middleware quan trọng**: middleware xử lý CORS/body-parser/auth thường phải đặt **trước** route handler cần nó; middleware log request nên đặt sớm nhất để log cả request bị lỗi ở middleware sau.

**Câu hỏi follow-up thường gặp:** "Làm sao đảm bảo app không bị crash hoàn toàn khi có `unhandledRejection`/`uncaughtException` xảy ra ở đâu đó ngoài request handler?" (Trả lời: đăng ký listener `process.on('unhandledRejection', ...)` và `process.on('uncaughtException', ...)` để log lỗi và **graceful shutdown** có kiểm soát — theo khuyến nghị Node.js, không nên cố "tiếp tục chạy" sau `uncaughtException` vì process có thể ở trạng thái không xác định, nên log rồi exit để process manager (PM2/Kubernetes) tự khởi động lại instance mới sạch).

---

### be-003
<!-- meta: level=senior; tags=api-design,rest,graphql -->
**VI:** So sánh REST và GraphQL. Trade-off thực tế khi chọn GraphQL cho 1 dự án mới?
**EN:** Compare REST and GraphQL. Real-world trade-offs when choosing GraphQL?

**Trả lời chi tiết:**
- **REST**: mỗi resource có endpoint cố định, response shape cố định theo endpoint — đơn giản, dễ cache ở tầng HTTP (CDN, browser cache dựa vào URL + method GET), dễ hiểu/debug (mở URL trong browser là thấy response). Nhược điểm: **over-fetching** (client nhận nhiều field không cần) và **under-fetching** (cần gọi nhiều endpoint liên tiếp để lấy đủ data cho 1 view — ví dụ lấy post rồi lấy riêng comments rồi lấy riêng author của từng comment — gây "waterfall request" chậm).
- **GraphQL**: client tự định nghĩa **chính xác field cần lấy** trong 1 query duy nhất, dù data nằm ở nhiều "resource" khác nhau theo tư duy REST — giải quyết trực tiếp vấn đề over/under-fetching. Phù hợp đặc biệt với **nhiều loại client khác nhau** cùng dùng 1 backend (mobile cần ít field hơn web) vì mỗi client tự query đúng field mình cần, không cần version riêng endpoint cho từng client.
- **Trade-off thực tế cần cân nhắc**:
  - **Caching HTTP-level mất tác dụng** — GraphQL thường dùng 1 endpoint `POST /graphql` duy nhất cho mọi query, không cache theo URL như REST được nữa; phải tự xây caching ở application-level (Apollo Client cache, DataLoader, persisted query + CDN cache theo hash).
  - **N+1 query problem** càng dễ xảy ra hơn REST vì resolver của mỗi field có thể tự query riêng — bắt buộc cần **DataLoader pattern** (batch + cache các request trong 1 tick) để tránh gọi DB N lần cho N item trong list.
  - **Độ phức tạp tăng ở backend**: cần định nghĩa schema, resolver, xử lý authorization **ở field-level** (phức tạp hơn REST vì REST chỉ cần check quyền ở endpoint-level) — ví dụ 1 field `user.email` có thể cần ẩn với 1 số role dù các field khác của `user` vẫn trả về bình thường.
  - **Rủi ro query quá sâu/quá nặng** (query phức tạp lồng nhiều cấp, hoặc client cố tình query gây tải nặng server) — cần giới hạn độ sâu query (`depth limiting`) và tính "cost" của query trước khi cho chạy.
- **Khi nào nên chọn GraphQL thực tế**: nhiều client khác nhau (web, mobile, 3rd-party) cần shape data khác nhau từ cùng data source, hoặc UI phức tạp cần aggregate data từ nhiều service/microservice (GraphQL làm tầng gateway tổng hợp — "Backend For Frontend" pattern). Khi nào REST vẫn tốt hơn: API đơn giản, ít loại client, cần cache HTTP mạnh (CDN), hoặc team chưa có kinh nghiệm GraphQL (độ phức tạp vận hành tăng không tương xứng lợi ích với use case nhỏ).

**Câu hỏi follow-up thường gặp:** "DataLoader giải quyết N+1 trong GraphQL như thế nào về cơ chế?" (Trả lời: DataLoader **batch** các lệnh gọi `.load(id)` xảy ra trong cùng 1 tick của event loop (nhờ microtask) thành **1 lần gọi duy nhất** `batchLoadFn([id1, id2, id3])` dùng `WHERE id IN (...)` thay vì N query riêng, đồng thời **cache** kết quả trong phạm vi 1 request để tránh load lại cùng ID nhiều lần trong cùng request).

---

### be-004
<!-- meta: level=senior; tags=auth,jwt,session -->
**VI:** So sánh Session-based Authentication và JWT (token-based). Khi nào chọn cái nào?
**EN:** Compare Session-based Authentication and JWT (token-based). When to choose each?

**Trả lời chi tiết:**
- **Session-based**: server tạo 1 session ID ngẫu nhiên sau khi login, lưu session data (user info) **ở server** (memory/Redis/DB), gửi session ID về client qua cookie (`httpOnly`, `secure`). Mỗi request sau đó, server lookup session data theo ID. **Dễ revoke ngay lập tức** (xóa session ở server là user bị logout ngay), nhưng cần **lưu trạng thái tập trung** (stateful) — khi scale nhiều server, cần session store chung (Redis) để mọi instance đều đọc được, hoặc sticky session (có nhược điểm riêng — xem `fundamentals.md` mục Load Balancer).
- **JWT (JSON Web Token)**: server **ký** (sign) 1 token chứa claims (user id, role, exp...) bằng secret/private key, gửi về client; client tự lưu (localStorage/cookie) và gửi kèm mỗi request trong header `Authorization: Bearer <token>`. Server chỉ cần **verify signature** để tin tưởng nội dung token, **không cần lưu trạng thái gì** (stateless) — rất phù hợp hệ phân tán/microservices vì bất kỳ service nào có public key/secret đều tự verify được, không cần hỏi lại 1 "session service" trung tâm.
- **Nhược điểm chính của JWT**: **không revoke ngay được** — token đã issue vẫn hợp lệ cho tới khi hết hạn (`exp`) dù server có muốn vô hiệu hóa ngay (ví dụ user đổi password, bị khóa account) — vì server không tra cứu "trạng thái" nào, chỉ verify signature + thời hạn. Giải pháp thường dùng: **access token TTL ngắn** (5–15 phút) kết hợp **refresh token TTL dài** lưu ở DB/Redis (có thể revoke refresh token ngay khi cần, access token cũ sẽ tự hết hạn sớm sau đó).
- **Vấn đề lưu JWT ở client**: `localStorage` dễ bị đánh cắp qua **XSS** (bất kỳ script injection nào đều đọc được); `httpOnly cookie` an toàn hơn với XSS (JS không đọc được cookie đó) nhưng lại cần phòng **CSRF** riêng (dùng `SameSite=Strict/Lax` cookie attribute + CSRF token cho request thay đổi state).
- **Khi nào chọn gì**: hệ thống monolith/ít service, cần revoke session dễ dàng, không quan tâm lắm tới horizontal scale phức tạp → Session-based đơn giản và an toàn hơn để reasoning. Hệ thống microservices/nhiều service cần verify độc lập không hỏi lại 1 nơi, mobile app, hoặc cần stateless cho serverless → JWT, nhưng phải thiết kế kỹ access/refresh token + revocation strategy cho đúng.

**Câu hỏi follow-up thường gặp:** "Nếu dùng JWT, làm sao vẫn 'revoke' được 1 token cụ thể trước khi nó hết hạn (ví dụ phát hiện token bị lộ)?" (Trả lời: duy trì 1 **blocklist/denylist** các `jti` (JWT ID) hoặc user bị revoke trong Redis với TTL = thời gian còn lại của token đó — mỗi request verify thêm bước check token có trong blocklist không; đánh đổi: thêm lại 1 phần "stateful lookup" làm giảm bớt lợi ích hoàn toàn stateless của JWT, nhưng chỉ cần check nhẹ ở Redis, không nặng như full session lookup).

---

### be-005
<!-- meta: level=senior; tags=auth,oauth,pkce -->
**VI:** Giải thích OAuth 2.0 Authorization Code Flow với PKCE. Tại sao PKCE cần thiết cho SPA/mobile app?
**EN:** Explain OAuth 2.0 Authorization Code Flow with PKCE. Why is PKCE necessary for SPAs/mobile apps?

**Trả lời chi tiết:**
- **Authorization Code Flow cơ bản**: (1) App redirect user tới Authorization Server (Google/GitHub...) kèm `client_id`, `redirect_uri`, `scope`; (2) User login + đồng ý cấp quyền; (3) Authorization Server redirect về `redirect_uri` kèm 1 **authorization code** (ngắn hạn, dùng 1 lần); (4) App (backend) dùng code này đổi lấy **access token** (và refresh token) bằng cách gọi trực tiếp tới Authorization Server kèm `client_secret` để xác thực chính app đó (không phải ai khác) đang đổi code.
- **Vấn đề với SPA/mobile app**: các app này **không thể giữ `client_secret` an toàn** — code chạy hoàn toàn ở client (browser/device), ai cũng có thể decompile app hoặc đọc JS bundle để lấy secret ra. Nếu kẻ tấn công chặn được **authorization code** (ví dụ qua malicious app đăng ký cùng custom URL scheme trên mobile, hoặc qua log/history), họ có thể tự đổi code đó lấy access token **mà không cần client_secret** — đây gọi là **authorization code interception attack**.
- **PKCE (Proof Key for Code Exchange)** giải quyết bằng cách thêm 1 bước xác thực ngay cả khi không có client_secret:
  1. App tự tạo 1 chuỗi ngẫu nhiên gọi là `code_verifier`, hash nó (SHA-256) ra `code_challenge`.
  2. Gửi `code_challenge` kèm request authorization ban đầu (bước redirect tới Authorization Server).
  3. Khi đổi code lấy token, app gửi kèm `code_verifier` (bản gốc chưa hash).
  4. Authorization Server tự hash `code_verifier` nhận được và so với `code_challenge` đã lưu từ bước đầu — chỉ khớp thì mới cấp token.
  - Kẻ tấn công dù chặn được authorization code vẫn **không có `code_verifier` gốc** (chỉ tồn tại trong app ban đầu, không đi qua network ở bước redirect) nên không đổi được code lấy token.
- **Hiện nay PKCE được khuyến nghị dùng cho cả confidential client** (không chỉ public client như SPA/mobile) như 1 lớp bảo vệ bổ sung — IETF best practice (RFC 9700) khuyến nghị PKCE là bắt buộc cho mọi Authorization Code Flow hiện đại.

**Câu hỏi follow-up thường gặp:** "Implicit Flow (cấp token trực tiếp qua URL fragment, không qua bước đổi code) vì sao giờ bị deprecated?" (Trả lời: access token nằm trực tiếp trong URL fragment dễ bị lộ qua browser history, log, referrer header, hoặc extension độc hại; không có cơ chế refresh token an toàn; OAuth 2.1/best practice hiện tại khuyến nghị dùng Authorization Code + PKCE cho mọi loại client, bỏ hẳn Implicit Flow).

---

### be-006
<!-- meta: level=senior; tags=auth,jwt,security -->
**VI:** Refresh Token Rotation là gì? Tại sao cần thiết để chống refresh token bị đánh cắp và dùng lại (replay attack)?
**EN:** What is Refresh Token Rotation? Why is it needed to prevent stolen refresh token replay attacks?

**Trả lời chi tiết:**
- **Refresh token thông thường**: 1 token sống lâu (ngày/tuần) dùng để lấy access token mới mà không cần user login lại. Nếu refresh token bị đánh cắp (XSS, log leak, device bị compromise), kẻ tấn công có thể **dùng mãi** để tự cấp access token mới liên tục, kể cả khi user đã đổi password (nếu hệ thống không check lại) — vì mỗi lần dùng refresh token để lấy access token mới, refresh token cũ vẫn giữ nguyên và còn hạn dùng tiếp.
- **Refresh Token Rotation**: mỗi lần refresh token được dùng để đổi access token mới, server **cấp luôn 1 refresh token MỚI** và **vô hiệu hóa refresh token cũ ngay lập tức** (lưu trạng thái "đã dùng" trong DB/Redis). Lợi ích: refresh token chỉ dùng được **đúng 1 lần** — nếu ai đó cố dùng lại 1 refresh token đã bị "tiêu" (dùng rồi), server phát hiện ngay đây là dấu hiệu **token bị đánh cắp** (vì refresh token hợp lệ chỉ nên được dùng 1 lần bởi đúng 1 client).
- **Phát hiện reuse attack (refresh token theft detection)**: khi phát hiện 1 refresh token đã bị dùng lại (replay), hệ thống nên **revoke toàn bộ family token** liên quan (tất cả access/refresh token được sinh ra từ chuỗi refresh đó) — vì rất có thể cả client thật và kẻ tấn công đều đang cùng cầm 1 refresh token tại thời điểm bị đánh cắp, không biết ai là "thật", nên an toàn nhất là bắt tất cả phải login lại.
- **Implementation thực tế**: lưu mỗi refresh token với `family_id` (chuỗi token sinh ra từ 1 lần login gốc) và trạng thái `used: boolean`; mỗi lần refresh, kiểm tra token hiện tại có `used = true` không — nếu có, revoke hết `family_id` đó và trả lỗi yêu cầu login lại; nếu chưa dùng, mark `used = true` và tạo token mới cùng `family_id`.
- **Kết hợp với httpOnly cookie**: refresh token nên lưu trong `httpOnly`, `secure`, `SameSite` cookie (không phải localStorage) để giảm bề mặt bị đánh cắp qua XSS ngay từ đầu — rotation là lớp bảo vệ bổ sung, không thay thế được việc lưu token an toàn từ đầu.

**Câu hỏi follow-up thường gặp:** "Nếu 2 request refresh cùng lúc do race condition (ví dụ 2 tab mở cùng app refetch đồng thời khi access token hết hạn), rotation có gây lỗi logout nhầm không?" (Trả lời: đây là vấn đề thực tế cần xử lý — thường giải quyết bằng cách cho phép 1 khoảng **grace period** ngắn (vài giây) refresh token cũ vẫn dùng được sau khi đã rotate, hoặc dùng mutex/lock ở client để đảm bảo chỉ 1 request refresh chạy tại 1 thời điểm, các request khác chờ kết quả của request đang refresh).

---

### be-007
<!-- meta: level=senior; tags=api-design,rate-limiting,redis -->
**VI:** Giải thích các chiến lược Rate Limiting (Token Bucket, Sliding Window, Fixed Window). Trade-off giữa chúng?
**EN:** Explain rate limiting strategies (Token Bucket, Sliding Window, Fixed Window). Trade-offs?

**Trả lời chi tiết:**
- **Fixed Window**: chia thời gian thành các window cố định (ví dụ mỗi phút), đếm số request trong window hiện tại, reset counter về 0 khi sang window mới. Đơn giản, ít tốn memory (chỉ cần 1 counter + timestamp window). **Nhược điểm chính**: hiện tượng **burst ở biên window** — client có thể gửi full quota ở cuối window này và full quota ngay ở đầu window kế tiếp, tạo ra gấp đôi traffic thực tế trong 1 khoảng thời gian ngắn quanh điểm nối 2 window, vượt quá rate limit dự kiến.
- **Sliding Window Log**: lưu **timestamp của từng request** trong 1 danh sách (thường bằng Redis sorted set, score = timestamp), mỗi request mới xóa các timestamp đã cũ hơn window size rồi đếm số còn lại — chính xác tuyệt đối, không có vấn đề burst ở biên, nhưng **tốn memory/compute** vì phải lưu & xử lý từng timestamp riêng, không scale tốt với traffic cực lớn.
- **Sliding Window Counter** (dung hòa 2 cách trên): dùng 2 counter của window hiện tại và window trước, tính rate limit **xấp xỉ** bằng công thức trọng số theo phần trăm thời gian đã trôi qua trong window hiện tại (ví dụ: `count = current_window_count + previous_window_count * (1 - elapsed_fraction)`) — gần chính xác như Sliding Window Log nhưng chỉ cần 2 counter, nhẹ hơn nhiều, là lựa chọn phổ biến trong thực tế (Cloudflare, nhiều API gateway dùng biến thể này).
- **Token Bucket**: mỗi client có 1 "bucket" chứa token, bucket được refill với tốc độ cố định (ví dụ 10 token/giây) tới 1 giới hạn tối đa (bucket capacity); mỗi request tiêu 1 token, nếu bucket rỗng thì reject/delay. Cho phép **burst có kiểm soát** (nếu bucket đang đầy, client có thể gửi 1 loạt request nhanh tới mức capacity) nhưng vẫn giới hạn **tốc độ trung bình dài hạn** đúng theo refill rate — mô hình linh hoạt và trực quan, được dùng rộng rãi (AWS API Gateway, Stripe API).
- **Leaky Bucket** (biến thể liên quan): xử lý request theo tốc độ cố định ra khỏi "bucket" giống hàng đợi FIFO có giới hạn kích thước, làm mượt traffic đều hơn Token Bucket (Token Bucket cho phép burst ngay, Leaky Bucket luôn output đều đặn) — phù hợp khi cần **smooth traffic** gửi xuống hệ thống phía sau hơn là chỉ giới hạn tổng số request.
- **Triển khai thực tế**: thường dùng Redis (atomic operations qua Lua script hoặc `INCR` + `EXPIRE`) để rate limit chia sẻ đúng giữa nhiều instance server — rate limit tính riêng từng instance (in-memory) sẽ sai vì tổng traffic thực tế gấp N lần giới hạn mong muốn khi có N instance.

**Câu hỏi follow-up thường gặp:** "Rate limit theo IP có vấn đề gì trong thực tế (ví dụ nhiều user cùng NAT/công ty dùng chung 1 IP public)?" (Trả lời: có thể gây false positive — chặn nhầm nhiều user hợp lệ chỉ vì họ chung 1 IP; giải pháp thực tế thường kết hợp rate limit theo **nhiều key khác nhau** cùng lúc: theo API key/user ID (chính xác nhất nếu có auth), theo IP (lớp bảo vệ chung chống abuse từ nguồn không xác định), và có thể theo fingerprint khác tùy mức độ nhạy cảm của endpoint).

---

### be-008
<!-- meta: level=senior; tags=microservices,message-queue,grpc -->
**VI:** Trong hệ thống microservices, các service giao tiếp với nhau qua những cách nào (REST/gRPC vs message queue)? Khi nào chọn giao tiếp đồng bộ, khi nào chọn bất đồng bộ?
**EN:** How do microservices communicate (REST/gRPC vs message queue)? When to choose sync vs async communication?

**Trả lời chi tiết:**
- **Giao tiếp đồng bộ (REST/gRPC)**: service A gọi trực tiếp service B và **chờ response** trước khi tiếp tục. Đơn giản để reasoning (giống gọi function bình thường), phù hợp khi A **cần kết quả ngay** để tiếp tục xử lý (ví dụ cần verify user trước khi tạo order). **gRPC** (dùng Protocol Buffers + HTTP/2) nhanh hơn REST/JSON đáng kể cho giao tiếp nội bộ giữa service (binary serialization nhẹ hơn JSON, hỗ trợ streaming 2 chiều) — thường dùng cho internal service-to-service, còn REST/JSON vẫn phổ biến cho public API (dễ đọc, debug, tương thích rộng với client ngoài).
- **Nhược điểm giao tiếp đồng bộ**: tạo ra **coupling thời gian thực** — nếu service B chậm/down, request của A cũng bị chậm/fail theo (hiệu ứng lan truyền lỗi — "cascading failure"), cần kết hợp Circuit Breaker/timeout để giảm thiểu (xem mục 3.10). Chuỗi gọi đồng bộ dài (A → B → C → D) cũng làm tăng latency tổng (cộng dồn latency từng bước) và khó debug khi lỗi (cần distributed tracing).
- **Giao tiếp bất đồng bộ (Message Queue — RabbitMQ, Kafka, SQS)**: service A publish 1 event/message vào queue rồi **tiếp tục ngay, không chờ** B xử lý — B tự consume message khi rảnh, độc lập hoàn toàn về thời gian với A. Giảm coupling đáng kể: A không cần biết B có đang sống hay không, B down tạm thời message vẫn nằm trong queue chờ xử lý sau (không mất data, khác với gọi API trực tiếp thất bại là mất luôn trừ khi tự retry).
- **Khi nào chọn gì**:
  - **Đồng bộ**: khi caller **cần response ngay để quyết định bước tiếp theo** (ví dụ "check inventory còn hàng không" trước khi cho thêm vào cart), hoặc flow đơn giản không cần decoupling nhiều.
  - **Bất đồng bộ**: khi tác vụ **không cần kết quả ngay** (gửi email xác nhận, ghi log, cập nhật analytics, notify service khác về 1 event đã xảy ra — "order created" event mà nhiều service khác muốn biết để tự xử lý phần của mình), hoặc khi cần **đảm bảo không mất việc** dù service xử lý tạm thời down (message queue giữ lại, retry tự động).
- **Kafka vs RabbitMQ (hay bị hỏi)**: RabbitMQ là message broker truyền thống (push-based, tốt cho task queue, routing phức tạp qua exchange/binding, message thường bị xóa sau khi consume xong). Kafka là **log-based streaming platform** — message được lưu **persistent theo thứ tự** trong 1 khoảng thời gian dài (retention), nhiều consumer group có thể đọc lại từ đầu độc lập nhau, phù hợp cho event sourcing, xử lý luồng dữ liệu lớn (clickstream, log aggregation) hơn là task queue đơn giản.

**Câu hỏi follow-up thường gặp:** "Message queue đảm bảo message không bị mất bằng cách nào — 'at-least-once' vs 'exactly-once' delivery nghĩa là gì?" (Trả lời: "at-least-once" — message được đảm bảo gửi tới consumer ít nhất 1 lần, nhưng có thể bị gửi **trùng** nếu consumer ack chậm/lỗi network sau khi đã xử lý xong (consumer cần tự viết **idempotent** để xử lý trùng không gây lỗi — xem `fundamentals.md` mục Idempotency); "exactly-once" khó đảm bảo tuyệt đối trong hệ phân tán thực tế, thường chỉ đạt được gần đúng bằng cách kết hợp idempotency ở consumer + deduplication theo message ID).

---

### be-009
<!-- meta: level=senior; tags=microservices,api-gateway,system-design -->
**VI:** API Gateway là gì? Nêu các trách nhiệm chính nó thường đảm nhận trong kiến trúc microservices.
**EN:** What is an API Gateway? What are its main responsibilities in a microservices architecture?

**Trả lời chi tiết:**
- API Gateway là 1 **điểm vào duy nhất** (single entry point) đứng trước toàn bộ hệ thống microservices, nhận mọi request từ client bên ngoài rồi route tới đúng service nội bộ phù hợp — client không cần biết/gọi trực tiếp tới từng service riêng lẻ (ẩn đi độ phức tạp nội bộ của hệ thống).
- **Các trách nhiệm chính thường gộp vào Gateway** (để không phải lặp lại logic này ở mỗi service riêng):
  - **Routing**: map request path/method tới đúng service backend tương ứng.
  - **Authentication/Authorization tập trung**: verify token 1 lần ở gateway trước khi forward request vào nội bộ (các service nội bộ có thể tin tưởng request đã qua gateway là đã authenticated, chỉ cần check authorization cụ thể theo resource nếu cần).
  - **Rate limiting/Throttling**: áp dụng chung cho toàn hệ thống hoặc theo client/API key.
  - **Request/Response transformation**: chuẩn hóa format, strip header nhạy cảm trước khi trả về client.
  - **Aggregation (Backend For Frontend pattern)**: 1 request từ client có thể được gateway gọi tới nhiều service nội bộ, gộp kết quả lại trả về 1 response duy nhất — giảm số round-trip cho client (đặc biệt quan trọng cho mobile, network latency cao).
  - **Caching response** cho các endpoint ít đổi, giảm tải service backend.
  - **Observability tập trung**: logging, metrics, tracing ở 1 điểm chung giúp dễ theo dõi traffic tổng thể hơn phải gộp log từ nhiều service riêng lẻ.
- **Rủi ro cần lưu ý**: Gateway trở thành **single point of failure** nếu không thiết kế high-availability (cần chạy nhiều instance + load balancer phía trước gateway); và nếu nhồi quá nhiều business logic vào gateway (không chỉ cross-cutting concern) sẽ biến nó thành **1 kiểu monolith ẩn** — nguyên tắc là gateway chỉ nên xử lý concern **chung cho mọi service** (auth, rate limit, routing), không nên chứa business logic riêng của 1 domain cụ thể.
- **Service Mesh (Istio, Linkerd) khác gì API Gateway**: API Gateway xử lý traffic **đi vào từ bên ngoài** (north-south traffic), Service Mesh xử lý giao tiếp **giữa các service nội bộ với nhau** (east-west traffic) — cung cấp mTLS, retry, circuit breaker, observability cho traffic nội bộ mà không cần mỗi service tự implement logic đó (thường triển khai dạng sidecar proxy đi kèm mỗi service).

**Câu hỏi follow-up thường gặp:** "Nếu Authentication được xử lý ở Gateway, service nội bộ có cần tự check auth lại không, hay tin tưởng hoàn toàn request đã qua Gateway?" (Trả lời tốt: nên áp dụng **defense in depth** — service nội bộ vẫn nên verify ít nhất 1 "internal trust signal" (ví dụ header/JWT nội bộ do Gateway ký gắn thêm thông tin user đã verify) thay vì hoàn toàn mù quáng tin request tới từ bất kỳ đâu trong network nội bộ — đặc biệt quan trọng nếu network nội bộ không hoàn toàn cách ly, hoặc có khả năng 1 service khác bị compromise và gọi trực tiếp service này bỏ qua Gateway).

---

### be-010
<!-- meta: level=senior; tags=microservices,resilience,circuit-breaker -->
**VI:** Circuit Breaker pattern là gì? Giải thích 3 trạng thái Closed/Open/Half-Open và khi nào mỗi trạng thái được kích hoạt.
**EN:** What is the Circuit Breaker pattern? Explain the Closed/Open/Half-Open states.

**Trả lời chi tiết:**
- Circuit Breaker bảo vệ hệ thống khỏi **cascading failure** khi 1 service phụ thuộc (dependency) đang gặp vấn đề (chậm/down) — tương tự cầu dao điện thật: tự "ngắt" kết nối tới dependency đang lỗi để tránh làm hệ thống gọi nó cũng bị kéo chậm/sập theo, thay vì cố gọi mãi vào 1 service chắc chắn đang fail.
- **3 trạng thái**:
  - **Closed** (trạng thái bình thường): mọi request được forward tới dependency như thường, circuit breaker chỉ **đếm số lỗi/tỷ lệ lỗi** trong 1 khoảng thời gian (sliding window). Nếu tỷ lệ lỗi vượt threshold (ví dụ >50% request lỗi trong 10 giây gần nhất) → chuyển sang **Open**.
  - **Open**: **chặn toàn bộ request** tới dependency ngay lập tức, trả lỗi/fallback **nhanh** (fail-fast) mà không tốn thời gian chờ timeout thật từ dependency đang lỗi — giúp caller không bị "treo" chờ vô ích, và giảm tải thêm cho dependency đang gặp sự cố (cho nó thời gian hồi phục). Sau 1 khoảng thời gian cố định (ví dụ 30 giây), tự chuyển sang **Half-Open** để thử lại.
  - **Half-Open**: cho phép **1 số lượng nhỏ request thử nghiệm** đi qua tới dependency thật — nếu các request thử này **thành công**, coi như dependency đã hồi phục, chuyển về **Closed** (mở lại hoàn toàn); nếu vẫn **thất bại**, quay lại **Open** ngay (tiếp tục chờ thêm 1 khoảng thời gian trước khi thử lại).
- **Kết hợp với Fallback**: khi circuit Open, nên có chiến lược fallback hợp lý thay vì chỉ trả lỗi trơ — ví dụ trả về data cached cũ (chấp nhận stale), trả về 1 giá trị mặc định an toàn, hoặc degrade gracefully (ẩn 1 phần UI không quan trọng phụ thuộc service đó thay vì để cả trang lỗi).
- **Khác biệt với Retry và Timeout**: Timeout giới hạn thời gian chờ 1 request đơn lẻ; Retry thử lại khi 1 request fail (cần kết hợp exponential backoff để tránh làm nặng thêm dependency đang quá tải); Circuit Breaker nhìn ở **mức tổng thể theo thời gian** (pattern lỗi lặp lại) để quyết định **ngừng gọi hoàn toàn tạm thời**, 3 cơ chế này thường **dùng kết hợp với nhau** (ví dụ: mỗi request có timeout + retry với backoff, và circuit breaker theo dõi tỷ lệ lỗi tổng để quyết định có nên tiếp tục cho request/retry đi qua hay chặn hẳn).

**Câu hỏi follow-up thường gặp:** "Circuit Breaker đặt ở đâu trong hệ thống — ở client gọi dependency, hay ở 1 proxy/service mesh chung?" (Trả lời: có thể đặt ở cả 2 mức — library-level ở chính code service gọi (ví dụ `opossum` trong Node.js, `resilience4j` trong Java) cho logic application-specific, hoặc ở **service mesh sidecar** (Istio/Envoy) để áp dụng đồng nhất cho mọi giao tiếp nội bộ mà không cần mỗi service tự code lại — lựa chọn phụ thuộc quy mô hệ thống và mức độ cần tùy biến logic fallback riêng theo từng service).

---

### be-011
<!-- meta: level=senior; tags=microservices,saga,distributed-transaction -->
**VI:** Trong kiến trúc microservices, mỗi service có database riêng (Database per Service). Làm sao xử lý transaction xuyên nhiều service? Giải thích Saga pattern.
**EN:** In microservices, each service owns its own database. How do you handle cross-service transactions? Explain the Saga pattern.

**Trả lời chi tiết:**
- **Database per Service**: mỗi service sở hữu hoàn toàn database của riêng mình, service khác **không được** truy cập trực tiếp DB của service khác (chỉ giao tiếp qua API/event) — giúp service thực sự độc lập (chọn loại DB phù hợp riêng, đổi schema không ảnh hưởng service khác, deploy độc lập). Đổi lại: **mất khả năng dùng transaction ACID xuyên service** như trong monolith (không có khái niệm `BEGIN TRANSACTION` chạy qua nhiều DB khác nhau 1 cách tự nhiên và hiệu quả — distributed transaction kiểu 2-phase commit tồn tại nhưng rất tốn hiệu năng, giảm availability, hiếm dùng thực tế ở quy mô lớn).
- **Saga pattern**: chia 1 "business transaction" lớn (xuyên nhiều service) thành **chuỗi các local transaction** độc lập ở từng service — mỗi bước thành công thì tiếp tục bước sau; nếu 1 bước **fail giữa đường**, hệ thống chạy các **compensating transaction** (giao dịch bù trừ) để "undo" lại các bước đã thành công trước đó theo thứ tự ngược lại — không có rollback tự động như ACID, mọi compensation phải được **tự định nghĩa thủ công** cho từng bước.
- **Ví dụ cụ thể — luồng đặt hàng**: (1) Order Service tạo order (status: pending) → (2) Inventory Service trừ kho → (3) Payment Service thu tiền. Nếu bước (3) thất bại (thẻ bị từ chối): chạy compensating transaction ngược lại — Inventory Service **hoàn kho** đã trừ ở bước (2), Order Service **đổi status order thành "cancelled"** — hệ thống về trạng thái nhất quán nghiệp vụ dù không có rollback DB tự động.
- **2 cách điều phối Saga**:
  - **Choreography**: không có "nhạc trưởng" trung tâm — mỗi service tự publish event sau khi hoàn thành bước của mình (`OrderCreated`, `InventoryReserved`, `PaymentCompleted`), service khác tự lắng nghe event liên quan và tự quyết hành động tiếp theo (bao gồm cả compensating action khi thấy event lỗi). Ưu điểm: đơn giản, không có điểm phụ thuộc trung tâm, các service decoupled tối đa. Nhược điểm: khi hệ thống có nhiều bước/service, rất **khó trace được luồng tổng thể** (logic nghiệp vụ bị "rải" khắp các service, không có nơi nào mô tả toàn bộ flow 1 cách rõ ràng) — dễ gây lỗi khó debug khi hệ thống lớn dần.
  - **Orchestration**: có 1 **Saga Orchestrator** trung tâm chủ động gọi lần lượt từng service theo đúng thứ tự định nghĩa trước, và tự quyết gọi compensating transaction nào khi 1 bước fail — logic nghiệp vụ tập trung ở 1 nơi, dễ theo dõi/debug/test hơn, nhưng tạo ra **1 điểm phụ thuộc trung tâm mới** (orchestrator trở thành phần quan trọng cần đảm bảo high-availability, và về mặt kiến trúc hơi giống "quay lại có 1 thành phần biết hết mọi thứ" — giảm nhẹ 1 phần lợi ích decoupling của microservices).
- **Eventual consistency là bản chất của Saga**: trong khoảng thời gian Saga đang chạy (trước khi hoàn tất hoặc compensate xong), hệ thống ở trạng thái **tạm thời không nhất quán** (ví dụ order đã "pending" nhưng kho chưa chắc đã trừ xong) — UI/business logic cần thiết kế để chấp nhận và xử lý đúng trạng thái "đang xử lý" này, không giả định mọi thứ atomic như trong 1 transaction DB thường.

**Câu hỏi follow-up thường gặp:** "Compensating transaction luôn 'undo' được hoàn toàn không — có trường hợp nào không thể compensate?" (Trả lời: không phải lúc nào cũng undo hoàn hảo được — ví dụ đã gửi email xác nhận cho user thì không thể "un-send" email, chỉ có thể gửi thêm email thông báo hủy; vì vậy thiết kế Saga cần nhận diện rõ bước nào **không thể đảo ngược thực sự** và đặt nó ở **cuối chuỗi** (sau các bước dễ compensate hơn) để giảm thiểu rủi ro cần "undo" 1 việc không thể undo).

---

### be-012
<!-- meta: level=senior; tags=security,cors,http -->
**VI:** CORS là gì? Giải thích "preflight request" và cách cấu hình CORS an toàn cho 1 API phục vụ nhiều domain.
**EN:** What is CORS? Explain the "preflight request" and safe CORS configuration for multi-domain APIs.

**Trả lời chi tiết:**
- **CORS (Cross-Origin Resource Sharing)**: cơ chế bảo mật **do browser thực thi** (không phải server) để kiểm soát 1 trang web ở origin A có được phép gọi API ở origin B khác không (khác scheme, domain, hoặc port tính là khác origin) — mặc định browser **chặn** cross-origin request trừ khi server B trả về header cho phép (`Access-Control-Allow-Origin`...). Đây là bảo vệ phía browser cho **user**, không phải bảo vệ cho server — 1 tool như `curl`/Postman gọi trực tiếp API không bị CORS chặn vì CORS chỉ áp dụng trong context browser.
- **Preflight request**: với request được coi là "không đơn giản" (non-simple) — method khác `GET/HEAD/POST`, có custom header (`Authorization`, `Content-Type: application/json` với số trường hợp), hoặc dùng credentials — browser **tự động gửi 1 request `OPTIONS`** trước tới server để "hỏi trước": "tôi (origin này) có được phép gửi request thật (method này, header này) không?" Server trả về header `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers` để xác nhận — chỉ khi preflight pass, browser mới gửi request thật.
- **Cấu hình an toàn cho nhiều domain**:
  - **Không dùng `Access-Control-Allow-Origin: *`** khi API cần gửi/nhận **credentials** (cookie, `Authorization` header dựa trên session) — spec CORS **cấm** kết hợp `*` với `Access-Control-Allow-Credentials: true` chính vì lý do an toàn (nếu cho phép, bất kỳ trang web nào trên internet đều gọi được API kèm cookie của user).
  - Thay vào đó: duy trì 1 **whitelist domain cụ thể** được phép (ví dụ `app.example.com`, `admin.example.com`), server **kiểm tra động** origin của request hiện tại có nằm trong whitelist không, nếu có thì **reflect đúng origin đó** vào header `Access-Control-Allow-Origin` (không phải reflect mù mọi origin bất kỳ gửi lên — phải thực sự so khớp với whitelist đã định nghĩa trước).
  - Giới hạn `Access-Control-Allow-Methods`/`Access-Control-Allow-Headers` chỉ đúng những gì API thực sự cần, không mở rộng tùy tiện.
  - Cache preflight bằng `Access-Control-Max-Age` để giảm số lần browser phải gửi lại OPTIONS request không cần thiết (giảm 1 round-trip network cho mỗi request thật).

**Câu hỏi follow-up thường gặp:** "CORS có bảo vệ được server khỏi CSRF không?" (Trả lời: **không** — CORS chỉ kiểm soát việc JavaScript ở origin khác có đọc được **response** không, nó không ngăn browser **gửi** request kèm cookie tới server (request vẫn được gửi và server vẫn xử lý, chỉ là JS ở origin khác không đọc được kết quả trả về) — đây chính xác là cơ chế của CSRF attack (form submit tới server khác kèm cookie tự động, kẻ tấn công không cần đọc response, chỉ cần request đó gây side-effect là đủ) — CSRF cần phòng riêng bằng CSRF token hoặc `SameSite` cookie, không thể dựa vào CORS).

---

### be-013
<!-- meta: level=senior; tags=nodejs,cluster,worker-threads -->
**VI:** So sánh Cluster module và Worker Threads trong Node.js. Khi nào dùng cái nào để scale ứng dụng?
**EN:** Compare Node.js Cluster module and Worker Threads. When to use each to scale?

**Trả lời chi tiết:**
- **Cluster module**: tạo ra **nhiều process con** (mỗi process có riêng 1 V8 instance, 1 event loop, 1 vùng memory hoàn toàn độc lập — không chia sẻ gì trực tiếp), thường tạo đúng bằng số CPU core (`os.cpus().length`) để tận dụng hết CPU đa nhân (vì 1 process Node.js chỉ chạy JS trên 1 thread chính duy nhất, không tự tận dụng nhiều core nếu không có cluster). Master process **load balance** (thường theo round-robin hoặc để OS tự chọn) các incoming connection tới các worker process.
- **Worker Threads**: tạo **nhiều thread trong cùng 1 process**, các thread có thể **chia sẻ memory trực tiếp** qua `SharedArrayBuffer` (hoặc truyền data qua `postMessage` theo cơ chế structured clone, giống Web Worker) — nhẹ hơn process rất nhiều (không cần khởi tạo lại toàn bộ V8 instance, module đã load).
- **Khi nào dùng Cluster**: app chủ yếu **I/O-bound** (web server nhận nhiều HTTP request, mỗi request không tốn CPU nhiều, chủ yếu chờ DB/network) — mục tiêu là tận dụng nhiều core để xử lý **nhiều connection đồng thời**, mỗi core 1 process riêng xử lý 1 phần traffic. Đây là cách scale phổ biến nhất cho web server Node.js (hoặc dùng PM2 cluster mode/Kubernetes nhiều pod thay vì tự quản lý Cluster module thủ công trong thực tế production).
- **Khi nào dùng Worker Threads**: có 1 **tác vụ CPU-bound nặng cụ thể** cần xử lý mà không muốn nó **block event loop chính** của request đang xử lý khác — ví dụ resize/xử lý ảnh, parse/transform file CSV rất lớn, tính toán hash phức tạp, chạy 1 thuật toán nặng. Đẩy task đó vào 1 Worker Thread riêng, main thread (và event loop chính xử lý HTTP request khác) không bị đứng trong lúc Worker đang tính toán.
- **So sánh chi phí**: Cluster tốn nhiều memory hơn đáng kể (N process = N lần toàn bộ runtime/module đã load vào memory riêng biệt — không share được gì), nhưng đổi lại **isolation hoàn toàn** (1 process crash không ảnh hưởng process khác, dễ restart độc lập). Worker Threads nhẹ hơn về memory (share nhiều phần runtime), nhưng viết code phức tạp hơn 1 chút khi cần truyền data lớn qua lại (phải serialize qua `postMessage` trừ khi dùng `SharedArrayBuffer` cho dữ liệu nhị phân thuần), và 1 lỗi nghiêm trọng trong Worker Thread (uncaught exception) **có thể crash cả process chứa nó** nếu không xử lý đúng.
- **Không thể dùng Worker Threads để "scale số connection"** như Cluster làm được — Worker Thread không tự nhận thêm HTTP connection riêng theo kiểu load balancing như Cluster, nó chỉ hữu ích để **xử lý 1 phần công việc CPU-bound cụ thể** tách khỏi main thread, không phải giải pháp thay thế cho việc scale throughput tổng của server.

**Câu hỏi follow-up thường gặp:** "Trong môi trường container/Kubernetes, có nên dùng Cluster module trong mỗi container, hay để 1 process mỗi container và scale bằng nhiều pod?" (Trả lời phổ biến trong thực tế hiện đại: thường **ưu tiên 1 process mỗi container, scale bằng nhiều pod/replica** qua Kubernetes — vì Kubernetes đã tự lo load balancing, health check, tự restart pod lỗi ở tầng orchestration, dùng thêm Cluster module bên trong mỗi container tạo thêm 1 lớp phức tạp không cần thiết và khó quan sát/debug qua log tập trung hơn).

---

### be-014
<!-- meta: level=senior; tags=nodejs,streams,backpressure -->
**VI:** Giải thích Stream trong Node.js (Readable, Writable, Duplex, Transform). "Backpressure" là gì và tại sao quan trọng khi xử lý file lớn?
**EN:** Explain Node.js Streams and backpressure.

**Trả lời chi tiết:**
- **Stream**: xử lý dữ liệu theo **từng chunk nhỏ tuần tự** thay vì load toàn bộ vào memory 1 lần — cực quan trọng khi làm việc với file/data lớn hơn nhiều so với RAM khả dụng (ví dụ xử lý file vài GB mà server chỉ có vài trăm MB RAM rảnh).
  - **Readable**: nguồn dữ liệu đọc ra theo chunk (`fs.createReadStream`, HTTP request body).
  - **Writable**: đích nhận dữ liệu theo chunk (`fs.createWriteStream`, HTTP response).
  - **Duplex**: cả đọc và viết trên cùng 1 stream (ví dụ TCP socket — nhận và gửi data độc lập 2 chiều).
  - **Transform**: dạng Duplex đặc biệt — đọc chunk vào, **biến đổi**, rồi viết chunk đã biến đổi ra (ví dụ `zlib.createGzip()` để compress, hoặc stream encrypt/decrypt).
- **Backpressure**: xảy ra khi **writable stream xử lý/ghi chậm hơn** tốc độ readable stream đẩy dữ liệu vào — nếu không kiểm soát, dữ liệu dồn lại (buffer) trong memory ngày càng nhiều chờ được ghi, có thể làm memory phình to mất kiểm soát (ngược lại hoàn toàn với mục đích dùng stream để tiết kiệm memory ngay từ đầu).
- **`.pipe()` tự động xử lý backpressure**: khi gọi `readable.pipe(writable)`, Node.js tự theo dõi giá trị trả về của `writable.write(chunk)` — nếu trả về `false` (nghĩa là internal buffer của writable đã đầy, vượt `highWaterMark`), `.pipe()` tự động **tạm dừng (`pause()`)** readable stream, chờ writable emit event `'drain'` (báo đã ghi xong đủ, buffer đã giảm) rồi mới **resume** readable tiếp tục đẩy chunk mới — toàn bộ cơ chế throttle này diễn ra tự động, không cần code thủ công.
- **Lỗi thường gặp khi tự viết code đọc/viết thủ công không qua `.pipe()`**: nếu tự lặp đọc chunk từ readable và gọi `writable.write()` liên tục **không check giá trị trả về**, sẽ bỏ qua hoàn toàn cơ chế backpressure — dữ liệu vẫn được đẩy vào buffer của writable nhanh hơn nó xử lý được, dẫn đúng tới vấn đề memory phình to kể trên. Vì vậy khuyến nghị **luôn dùng `.pipe()`** (hoặc `stream.pipeline()` — bản hiện đại hơn, tự động xử lý luôn cả việc cleanup resource và forward lỗi đúng cách giữa các stream trong chuỗi) thay vì tự quản lý thủ công trừ khi có lý do đặc biệt.
  ```js
  const { pipeline } = require('stream');
  pipeline(
    fs.createReadStream('input.csv'),
    csvParser(),       // Transform stream
    fs.createWriteStream('output.json'),
    (err) => { if (err) console.error('Pipeline failed:', err); }
  );
  ```

**Câu hỏi follow-up thường gặp:** "`highWaterMark` là gì và ảnh hưởng gì tới hiệu năng/memory usage của stream?" (Trả lời: `highWaterMark` là ngưỡng kích thước buffer nội bộ của stream (mặc định 16KB cho stream thường, 64KB cho file) — khi buffer vượt ngưỡng này, `write()` trả về `false` để báo hiệu backpressure; đặt `highWaterMark` cao hơn cho phép buffer nhiều hơn trước khi throttle (có thể tăng throughput nếu I/O phía dưới nhanh và ổn định) nhưng cũng tốn nhiều memory hơn mỗi lúc — cần cân bằng theo đặc tính traffic thực tế, không có giá trị "đúng" chung cho mọi trường hợp).

---

### be-015
<!-- meta: level=senior; tags=security,owasp,api-security -->
**VI:** Nêu các lỗ hổng bảo mật API phổ biến (SQL/NoSQL Injection, Mass Assignment, Broken Object Level Authorization) và cách phòng tránh ở tầng Node.js/Express.
**EN:** Common API security vulnerabilities and prevention at the Node.js/Express layer.

**Trả lời chi tiết:**
- **SQL/NoSQL Injection**: xảy ra khi nối trực tiếp input của user vào câu query thay vì tham số hóa — attacker chèn syntax SQL/query operator để thay đổi ý nghĩa câu query ban đầu (ví dụ bypass login bằng `' OR '1'='1`). **Phòng tránh**: luôn dùng **parameterized query**/prepared statement (driver tự escape giá trị đúng cách, tách biệt hoàn toàn code query và data) hoặc ORM (Prisma, Sequelize, TypeORM) đã tự xử lý việc này ở tầng dưới — tuyệt đối không nối string thủ công `` `SELECT * FROM users WHERE id = ${userInput}` ``. Với MongoDB, rủi ro tương tự là **operator injection** — nếu body request được parse trực tiếp vào query (`User.find(req.body)`), attacker có thể gửi `{ "password": { "$ne": null } }` để bypass điều kiện mong đợi; cần validate schema input chặt (chỉ cho phép đúng type/field mong đợi, reject nếu value là object lạ khi field đó phải là string/number).
- **Mass Assignment**: xảy ra khi code tự động gán **toàn bộ** field trong request body vào model/entity (`Object.assign(user, req.body)` hoặc tương tự) — attacker có thể gửi thêm field không nên tự sửa được qua API thông thường (ví dụ `{ name: "A", role: "admin" }` khi endpoint chỉ nên cho sửa `name`) để tự leo quyền. **Phòng tránh**: luôn **whitelist rõ ràng field được phép cập nhật** qua từng endpoint cụ thể (destructure đúng field cần, hoặc dùng schema validation như Zod/Joi để strip field không khai báo trước khi đưa vào update logic) — không bao giờ tin tưởng "field nào có trong body thì chắc là field được phép sửa".
- **Broken Object Level Authorization (BOLA)** — theo OWASP API Security Top 10, đây là **lỗ hổng phổ biến nhất** trong các API thực tế: xảy ra khi API chỉ check "user đã login chưa" (authentication) mà **quên check** "user này có quyền truy cập đúng resource ID cụ thể đang request không" (authorization theo ownership) — ví dụ endpoint `GET /orders/:id` chỉ check có JWT hợp lệ, nhưng không check order đó thuộc về chính user trong JWT, cho phép user A đổi `id` trên URL để xem/sửa order của user B. **Phòng tránh**: mọi endpoint thao tác với 1 resource cụ thể theo ID phải **luôn kiểm tra ownership/quyền truy cập đúng resource đó** ở tầng business logic (query kèm điều kiện `WHERE id = ? AND user_id = ?`, hoặc check riêng sau khi load resource), không chỉ dựa vào việc "đã qua middleware auth" là đủ.
- **Các lớp phòng vệ bổ sung nên có**: `helmet` middleware (tự set 1 số security header chuẩn như `X-Content-Type-Options`, giảm 1 số vector attack cơ bản), validate input chặt ngay tại **boundary** (API layer) trước khi dữ liệu đi sâu vào business logic (fail fast với dữ liệu sai format), giới hạn kích thước payload (`express.json({ limit: '1mb' })`) để tránh DoS bằng payload khổng lồ, và rate limiting (mục 3.7) để giảm bề mặt cho brute-force/abuse.

**Câu hỏi follow-up thường gặp:** "Giữa Authentication và Authorization, lỗi BOLA thuộc về cái nào, và vì sao nhiều team vẫn mắc lỗi này dù đã có middleware auth đầy đủ?" (Trả lời: BOLA là lỗi **Authorization** (quyền truy cập resource cụ thể), không phải Authentication (xác định danh tính) — nhiều team sai vì middleware auth chỉ trả lời được "ai đang gọi request này", còn "người này có được phép đụng vào đúng resource ID này không" là business logic riêng của **từng endpoint**, dễ bị quên nếu không có convention/code review bắt buộc check ownership mỗi khi thêm endpoint CRUD mới theo ID).
