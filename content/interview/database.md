---
title: Database
slug: database
kind: interview
order: 4
description: SQL, NoSQL, indexing, caching, transaction
updated: 2026-12-01
---

# 4. Database (SQL, NoSQL, Indexing, Caching, Transaction)

> Câu trả lời ở mức Senior: phân tích sâu, trade-off, ví dụ code, và câu hỏi follow-up interviewer hay hỏi tiếp.

### db-001
<!-- meta: level=senior; tags=database,sql,nosql -->
**VI:** So sánh SQL và NoSQL. Khi nào chọn cái nào cho 1 hệ thống thực tế?
**EN:** Compare SQL and NoSQL databases. When to choose each for a real system?

**Trả lời chi tiết:**
- **SQL (relational)**: schema cố định, quan hệ giữa bảng rõ ràng (foreign key), hỗ trợ **ACID transaction** mạnh, **JOIN** mạnh để truy vấn dữ liệu quan hệ phức tạp. Phù hợp khi dữ liệu có **cấu trúc rõ ràng, quan hệ nhiều chiều**, cần tính nhất quán cao (tài chính, đơn hàng, inventory) — nơi sai lệch dữ liệu (ví dụ số dư tài khoản) gây hậu quả nghiêm trọng.
- **NoSQL** chia thành nhiều loại, mỗi loại giải quyết 1 nhu cầu khác nhau, không phải "1 kiểu duy nhất đối lập SQL":
  - **Document (MongoDB)**: lưu dữ liệu dạng JSON/BSON linh hoạt schema, phù hợp khi model nghiệp vụ hay thay đổi, hoặc dữ liệu tự nhiên là 1 object lồng nhau (user profile, content management).
  - **Key-Value (Redis, DynamoDB)**: truy xuất cực nhanh theo key, phù hợp cache, session store, feature flag.
  - **Column-family (Cassandra, HBase)**: tối ưu viết/đọc khối lượng lớn theo pattern truy vấn cố định, scale ngang tốt, phù hợp time-series/event log khối lượng khổng lồ.
  - **Graph (Neo4j)**: tối ưu truy vấn quan hệ nhiều cấp (social network, recommendation) mà SQL JOIN nhiều bảng sẽ rất chậm.
- **Trade-off cốt lõi (theo CAP theorem — đã nói ở `fundamentals.md`)**: hầu hết NoSQL đánh đổi **consistency chặt** để lấy **availability + khả năng scale ngang** dễ dàng hơn SQL truyền thống (SQL truyền thống scale ngang khó vì transaction/JOIN xuyên nhiều node tốn kém). Nhiều NoSQL hiện đại (MongoDB, Cassandra) đã hỗ trợ transaction ở mức độ nhất định nhưng thường **giới hạn hơn** so với RDBMS (ví dụ transaction đa document trong MongoDB có chi phí performance đáng kể hơn transaction đơn document).
- **Quyết định thực tế** không nên dựa vào "NoSQL luôn scale tốt hơn" (ngộ nhận phổ biến) mà dựa vào: **shape của dữ liệu** (quan hệ chặt → SQL; document độc lập → NoSQL), **pattern truy vấn** (cần JOIN phức tạp, ad-hoc query → SQL; biết trước access pattern cố định, cần throughput cực cao → NoSQL), và **yêu cầu consistency** (giao dịch tài chính → SQL với ACID; feed/activity log chấp nhận eventual consistency → NoSQL). Nhiều hệ thống thực tế dùng **polyglot persistence** — SQL cho dữ liệu lõi nghiệp vụ, Redis cho cache, Elasticsearch cho search, không có "1 DB cho tất cả".

**Detailed answer (EN):**
- **SQL (Relational)**: enforces a fixed schema, explicit table relationships (foreign keys), strong **ACID transactions**, and powerful **JOINs** for complex relational queries. Ideal when data has a **well-defined structure and multi-dimensional relationships** requiring strict consistency (finance, orders, inventory)—where data discrepancies (e.g., account balances) have severe consequences.
- **NoSQL** encompasses several distinct models, each designed for a specific workload rather than being a single monolith opposite SQL:
  - **Document (MongoDB)**: stores flexible-schema JSON/BSON documents; well suited to rapidly evolving domain models or naturally nested objects (user profiles, content management).
  - **Key-Value (Redis, DynamoDB)**: ultra-fast lookups by key; ideal for caching, session stores, and feature flags.
  - **Column-family (Cassandra, HBase)**: optimized for massive read/write throughput with fixed access patterns and seamless horizontal scaling; fits high-volume time-series data and event logs.
  - **Graph (Neo4j)**: optimized for multi-hop relationship traversals (social networks, recommendation engines) where multi-table SQL JOINs become prohibitively slow.
- **Core trade-off (CAP theorem — covered in `fundamentals.md`)**: most NoSQL databases trade **strict consistency** for higher **availability and easier horizontal scaling** compared to traditional SQL (scaling traditional SQL horizontally is harder because cross-node transactions and JOINs are expensive). Many modern NoSQL databases (MongoDB, Cassandra) now support transactions to some degree, though typically with **more constraints** than an RDBMS (e.g., multi-document transactions in MongoDB incur significantly higher performance overhead than single-document atomic operations).
- **Practical decision framework**: avoid the common misconception that "NoSQL always scales better." Base the choice on: **data shape** (tightly relational → SQL; self-contained documents → NoSQL), **query patterns** (complex JOINs and ad-hoc queries → SQL; fixed, predictable access patterns requiring extreme throughput → NoSQL), and **consistency requirements** (financial transactions → SQL with ACID; feeds/activity logs that tolerate eventual consistency → NoSQL). Many production architectures adopt **polyglot persistence**—SQL for core transactional data, Redis for caching, Elasticsearch for search—because no single database fits every need.

**Follow-up:**

#### fu-1
**VI:** MongoDB có hỗ trợ JOIN không, và nếu không thì xử lý quan hệ giữa collection thế nào?
**EN:** Does MongoDB support JOINs, and how should you model relationships across collections?

**Trả lời:**
- **Có `$lookup` nhưng không tương đương SQL JOIN**: MongoDB cung cấp `$lookup` (và `$graphLookup`) trong aggregation pipeline để thực hiện left outer join giữa các collection, nhưng không có cost-based join optimizer đa chiến lược (Hash/Merge Join) như RDBMS, nên hiệu năng giảm mạnh trên tập dữ liệu lớn.
- **Điều kiện để `$lookup` chạy chấp nhận được**: bắt buộc phải có index trên `foreignField` ở collection đích và đặt `$match` lọc dữ liệu sớm nhất trước `$lookup` để giảm số document đầu vào; nếu không, MongoDB rơi vào nested-loop collection scan rất tốn CPU/I/O.
- **Cách tiếp cận mặc định của MongoDB — Embedding/Denormalization**: nhúng dữ liệu đọc cùng nhau trực tiếp vào document cha để đọc xong trong 1 round-trip thay vì join lúc runtime; chỉ tách sang referencing + `$lookup` khi quan hệ là many-to-many, dữ liệu dùng chung nhiều nơi, hoặc mảng con có nguy cơ phình to không giới hạn (xem `db-012`).
- **Giới hạn quan trọng**: trong sharded cluster, `$lookup` xuyên shard gây scatter-gather tốn băng thông mạng đáng kể — nếu access pattern đòi hỏi join phức tạp liên tục giữa nhiều thực thể, đó là tín hiệu nên dùng SQL ngay từ đầu.

**Answer (EN):**
- **`$lookup` exists, but it is not an RDBMS-grade JOIN**: MongoDB offers `$lookup` (and `$graphLookup`) in aggregation pipelines for left-outer-join semantics, yet it lacks a full cost-based join planner (such as Hash or Merge Joins), so throughput degrades sharply on large cross-collection datasets.
- **Making `$lookup` tolerable**: always index `foreignField` on the target collection and place `$match` stages as early as possible before `$lookup` to shrink the input set; otherwise MongoDB falls back to expensive nested-loop collection scans.
- **Idiomatic MongoDB modeling favors embedding**: denormalize and embed data that is read together so queries finish in a single document fetch; reserve references plus `$lookup` for shared entities, many-to-many links, or unbounded child lists (see `db-012`).
- **Sharding caveat**: cross-shard `$lookup` triggers costly scatter-gather traffic across shards—if your workload relies heavily on arbitrary multi-entity joins, a relational database is usually the right tool from day one.

#### fu-2
**VI:** PostgreSQL đã có kiểu `JSONB` kèm GIN index — khi nào `JSONB` đủ dùng thay vì thêm MongoDB vào kiến trúc?
**EN:** PostgreSQL supports `JSONB` with GIN indexes—when is `JSONB` enough instead of introducing MongoDB into the stack?

**Trả lời:**
- **Khi nào `JSONB` trong PostgreSQL là lựa chọn vượt trội**: phần lớn dữ liệu vẫn có cấu trúc quan hệ rõ ràng (users, orders, billing), chỉ 1 số thuộc tính phụ có schema linh hoạt (product attributes, webhook payloads, user preferences) — dùng `JSONB` giữ trọn vẹn ACID, JOIN và chỉ vận hành 1 database duy nhất.
- **Hiệu năng truy vấn với GIN index**: `JSONB` lưu dạng binary đã parse sẵn, kết hợp `GIN` index (`jsonb_path_ops` cho toán tử `@>`) cho phép lọc nhanh bên trong payload mà không cần full scan; thậm chí có thể tạo expression/partial index lên các field JSON hay truy vấn nhất.
- **Hạn chế của `JSONB` cần biết**: update 1 field nhỏ trong document `JSONB` lớn buộc PostgreSQL viết lại toàn bộ tuple theo cơ chế MVCC (gây write amplification và table bloat); thống kê (statistics) của query planner cho các key lồng sâu trong `JSONB` cũng kém chính xác hơn cột quan hệ chuẩn.
- **Khi nào thực sự cân nhắc MongoDB**: toàn bộ domain là document-centric với update từng phần lồng sâu ở tần suất cao, cần horizontal sharding tích hợp sẵn theo shard key ngay từ lớp DB, hoặc team cần aggregation pipeline/change streams chuyên biệt cho document mà Postgres đơn node không còn đáp ứng được.

**Answer (EN):**
- **When PostgreSQL `JSONB` wins**: your core domain is still relational (users, orders, billing) and only a slice of data needs flexible attributes (product specs, webhook payloads, preferences)—`JSONB` preserves full ACID transactions and JOINs without adding a second database to operate.
- **Indexing flexibility**: `JSONB` stores pre-parsed binary data and pairs well with `GIN` indexes (especially `jsonb_path_ops` for `@>` containment queries) or targeted B-Tree expression indexes on frequently filtered JSON keys.
- **Real `JSONB` drawbacks**: updating a single nested field inside a large `JSONB` blob rewrites the entire row tuple under PostgreSQL MVCC (driving write amplification and bloat), and the planner collects weaker statistics on nested JSON fields than on typed columns.
- **When MongoDB is genuinely justified**: the workload is overwhelmingly document-centric with frequent in-place sub-document updates, native horizontal sharding is an active requirement, or document-native features (aggregation pipelines, flexible schema governance) outweigh relational integrity.

#### fu-3
**VI:** Trong kiến trúc polyglot persistence (ví dụ PostgreSQL + Elasticsearch), làm sao đồng bộ dữ liệu giữa 2 DB mà không bị lệch (dual-write drift)?
**EN:** In a polyglot persistence setup (e.g., PostgreSQL + Elasticsearch), how do you keep both stores in sync without dual-write drift?

**Trả lời:**
- **Tại sao dual-write trực tiếp ở app code dễ lỗi**: ghi PostgreSQL xong rồi gọi API ghi Elasticsearch không có atomicity — nếu app crash giữa chừng, network timeout, hoặc 2 request cập nhật đồng thời đến Elasticsearch ngược thứ tự, dữ liệu giữa 2 hệ thống sẽ lệch âm thầm và rất khó phát hiện.
- **Transactional Outbox Pattern**: trong cùng 1 ACID transaction ghi bảng nghiệp vụ ở PostgreSQL, app ghi thêm 1 event vào bảng `outbox`; một worker/poller đọc `outbox` và đẩy sang Elasticsearch/message broker với cơ chế retry — đảm bảo at-least-once delivery gắn liền với commit của DB.
- **Change Data Capture (CDC) với Debezium**: đọc trực tiếp PostgreSQL WAL (logical replication) để stream mọi thay đổi đã commit sang Kafka rồi consumer cập nhật Elasticsearch — tách biệt hoàn toàn khỏi app code, giữ đúng thứ tự thay đổi theo từng primary key và không tạo thêm tải polling lên bảng chính.
- **Vận hành thực tế**: consumer ghi vào Elasticsearch phải **idempotent** (dùng document ID + version/timestamp từ DB để bỏ qua event cũ đến muộn), đồng thời luôn có job **reconciliation/re-index** định kỳ để kiểm tra và sửa sai lệch khi xảy ra sự cố.

**Answer (EN):**
- **Why naive application dual-writes fail**: writing to PostgreSQL and then calling Elasticsearch lacks atomicity—a crash, network timeout, or out-of-order concurrent requests silently leave the two stores out of sync.
- **Transactional Outbox pattern**: insert an event row into an `outbox` table inside the exact same PostgreSQL transaction as the business mutation; a relay worker then publishes pending outbox rows to Elasticsearch or a broker with retries, guaranteeing at-least-once propagation tied to the commit.
- **Log-based CDC (e.g., Debezium)**: tail PostgreSQL's WAL via logical replication and stream committed changes through Kafka into an indexing consumer—decoupling sync logic from application code, preserving per-key ordering, and avoiding extra polling load on primary tables.
- **Operational safeguards**: make the Elasticsearch consumer **idempotent** (using deterministic document IDs and monotonic DB versions to reject stale events) and maintain an automated **re-index / reconciliation** pipeline to detect and heal drift.

---

### db-002
<!-- meta: level=senior; tags=database,acid,transaction -->
**VI:** Giải thích ACID. Cho ví dụ cụ thể minh họa từng tính chất.
**EN:** Explain ACID properties with concrete examples for each.

**Trả lời chi tiết:**
- **Atomicity (Tính nguyên tử)**: toàn bộ transaction **thành công hết hoặc thất bại hết**, không có trạng thái "nửa vời". Ví dụ: chuyển tiền giữa 2 tài khoản gồm 2 bước (trừ tiền A, cộng tiền B) — nếu bước cộng tiền B lỗi (ví dụ crash giữa đường), bước trừ tiền A ở trên **phải tự động rollback**, không thể để tiền "biến mất" khỏi A mà không tới B.
- **Consistency (Tính nhất quán)**: transaction chỉ đưa database từ 1 trạng thái hợp lệ **sang 1 trạng thái hợp lệ khác**, không vi phạm constraint đã định nghĩa (foreign key, unique, check constraint, trigger). Ví dụ: constraint "số dư không được âm" — nếu transaction trừ tiền khiến số dư thành âm, DB phải reject toàn bộ transaction đó, không cho phép database rơi vào trạng thái vi phạm rule.
- **Isolation (Tính cô lập)**: nhiều transaction chạy đồng thời **không ảnh hưởng lẫn nhau** như thể chúng chạy tuần tự (mức độ "như thể tuần tự" phụ thuộc **isolation level** cụ thể — xem mục 4.4, không phải lúc nào cũng cô lập hoàn hảo 100%). Ví dụ: 2 transaction cùng đọc/sửa số dư 1 tài khoản đồng thời — cần đảm bảo không xảy ra lost update (2 transaction cùng đọc giá trị cũ, cùng ghi đè, 1 trong 2 update bị mất).
- **Durability (Tính bền vững)**: sau khi transaction **commit thành công**, dữ liệu phải **tồn tại vĩnh viễn** dù hệ thống crash/mất điện ngay sau đó — đảm bảo bằng cách ghi **write-ahead log (WAL)** xuống disk trước khi xác nhận commit với client (DB có thể recover lại đúng trạng thái từ log ngay cả khi crash giữa lúc ghi data file thật).
- **Lưu ý thực tế thường bị hỏi sai**: nhiều người nghĩ ACID chỉ có ở SQL, nhưng **Atomicity/Durability là thuộc tính engine-level** (ví dụ MongoDB cũng có WAL + atomic ở mức document); còn **Isolation** là thứ có **nhiều mức độ** (không phải có/không) — đây là điểm hay bị hỏi sâu hơn trong interview Senior.

**Detailed answer (EN):**
- **Atomicity**: the entire transaction either **succeeds completely or fails completely**—never leaving a half-applied state. Example: transferring funds between two accounts requires two steps (debiting A, crediting B); if crediting B fails (e.g., due to a mid-flight crash), debiting A **must automatically roll back** so money never disappears from A without reaching B.
- **Consistency**: a transaction only transitions the database from one valid state **to another valid state**, preserving all defined invariants and constraints (foreign keys, unique constraints, check constraints, triggers). Example: with a "non-negative balance" check constraint, if a debit would make the balance negative, the database must reject the entire transaction rather than allowing an invalid state.
- **Isolation**: concurrent transactions **do not interfere with one another**, behaving as if they ran serially (how strictly "serial" depends on the chosen **isolation level** — see section 4.4; isolation is not always 100% strict). Example: two transactions concurrently reading and updating the same account balance must prevent a lost update (both reading the stale balance, both writing back, and one update silently overwriting the other).
- **Durability**: once a transaction **commits**, its changes **persist permanently** even if the server crashes or loses power immediately afterward—achieved by flushing a **Write-Ahead Log (WAL)** to disk before acknowledging the commit to the client (allowing the database to replay the log and recover the exact committed state even if a crash occurs before dirty pages reach the main data files).
- **Common interview nuance**: many engineers assume ACID exists only in SQL, yet **Atomicity and Durability are storage-engine properties** (for instance, MongoDB also uses a WAL/journal and provides single-document atomicity); meanwhile, **Isolation** is a **spectrum of levels** rather than a binary toggle—which is where Senior interviews usually dig deeper.

**Follow-up:**

#### fu-1
**VI:** Trong hệ phân tán (dữ liệu trải nhiều node/service), ACID truyền thống có còn áp dụng được dễ dàng không?
**EN:** In a distributed system spanning multiple nodes or services, can traditional ACID transactions still be applied easily?

**Trả lời:**
- **Không dễ vì chi phí điều phối xuyên mạng**: các giao thức distributed transaction như Two-Phase Commit (2PC) yêu cầu mọi participant giữ lock suốt 2 vòng mạng (Prepare → Commit), làm tăng mạnh tail latency và giảm throughput khi số node tăng.
- **Điểm nghẽn availability (blocking protocol)**: trong 2PC, nếu coordinator crash sau pha Prepare, các participant buộc phải tiếp tục giữ lock trong trạng thái không chắc chắn cho tới khi coordinator hồi phục — vi phạm trực tiếp mục tiêu high availability.
- **Giải pháp thực tế — Saga Pattern (xem `backend.md` `be-011`)**: tách nghiệp vụ xuyên service thành chuỗi local ACID transaction độc lập; nếu bước sau thất bại, chạy **compensating transaction** để hoàn tác nghiệp vụ các bước trước thay vì DB rollback tự động.
- **Đánh đổi cần thiết kế ở tầng ứng dụng**: vì Saga không có Isolation toàn cục (trạng thái trung gian có thể bị đọc thấy — dirty read ở mức nghiệp vụ), cần bổ sung **idempotency key**, trạng thái trung gian rõ ràng (ví dụ `PENDING`/`CONFIRMED`), và cơ chế semantic lock để tránh race condition.

**Answer (EN):**
- **Traditional distributed ACID does not scale cleanly**: protocols like Two-Phase Commit (2PC) force every participating database to hold locks across multiple network round-trips (Prepare then Commit), inflating tail latency and capping throughput.
- **Blocking availability risk**: if the 2PC coordinator crashes after the Prepare phase, participants stay stuck holding locks in an uncertain state until the coordinator recovers, directly hurting system availability.
- **Production alternative — the Saga pattern (see `backend.md` `be-011`)**: decompose cross-service workflows into a sequence of local ACID transactions; when a downstream step fails, execute **compensating transactions** to undo prior business effects instead of relying on atomic DB rollbacks.
- **Application-level trade-offs**: because Sagas sacrifice global isolation (intermediate states become visible), you must build in **idempotency keys**, explicit intermediate statuses (e.g., `PENDING` / `CONFIRMED`), and semantic locking to handle concurrent requests safely.

#### fu-2
**VI:** Write-Ahead Log (WAL) đảm bảo Durability và crash recovery như thế nào, và `synchronous_commit` đánh đổi điều gì?
**EN:** How does Write-Ahead Logging (WAL) guarantee durability and crash recovery, and what does `synchronous_commit` trade off?

**Trả lời:**
- **Nguyên tắc cốt lõi của WAL**: mọi thay đổi dữ liệu phải được ghi tuần tự (sequential append) vào file WAL và `fsync` xuống đĩa bền vững **trước** khi DB báo commit thành công và trước khi dirty page được flush ngẫu nhiên xuống data file — nhờ sequential I/O nhanh hơn random I/O rất nhiều.
- **Checkpoint và Crash Recovery**: định kỳ DB thực hiện **checkpoint** để đẩy các dirty page từ buffer pool xuống data file và đánh dấu vị trí an toàn; nếu server crash đột ngột, khi khởi động lại DB chỉ cần replay (redo) các bản ghi WAL từ checkpoint gần nhất cho transaction đã commit và hủy bỏ (undo/ignore) các transaction chưa commit.
- **Đánh đổi của `synchronous_commit` (PostgreSQL)**: mặc định (`on`) chờ WAL `fsync` xuống đĩa (và chờ standby nếu bật sync replication) mới trả ACK cho client — đảm bảo không mất transaction đã commit. Tắt `synchronous_commit = off` trả ACK ngay khi ghi vào WAL buffer trên RAM, tăng mạnh write throughput nhưng chấp nhận mất vài trăm ms transaction gần nhất nếu DB crash đột ngột (dữ liệu vẫn nhất quán, không bị corrupt).
- **Độ bền lưu trữ thực sự cần phần cứng đúng cấu hình**: nếu ổ đĩa/controller tắt write barrier hoặc giả mạo `fsync` (volatile write cache không có pin dự phòng), DB vẫn có thể mất dữ liệu hoặc hỏng page khi mất điện bất ngờ dù bật WAL.

**Answer (EN):**
- **Core WAL rule**: every modification is appended sequentially to the log and flushed via `fsync` to durable storage **before** acknowledging commit to the client and before dirty pages reach the main data files—turning random disk writes on the critical path into fast sequential I/O.
- **Checkpoints and recovery**: background **checkpoints** periodically flush dirty buffer-pool pages to data files and record a safe recovery point; after a crash, the engine replays committed WAL records from the last checkpoint (redo) and discards uncommitted changes.
- **PostgreSQL `synchronous_commit` trade-off**: the default (`on`) waits for WAL `fsync` (and standby acknowledgment under sync replication) before returning, guaranteeing zero committed data loss. Setting `synchronous_commit = off` acknowledges commits from memory for much higher write throughput, risking a narrow window (tens to hundreds of milliseconds) of lost recent commits on a crash—while still preserving database consistency without corruption.
- **Storage layer caveat**: WAL durability still depends on honest `fsync` semantics—storage controllers with unbacked volatile write caches that ignore flush barriers can lose acknowledged writes or corrupt pages on sudden power loss.

#### fu-3
**VI:** Tại sao chữ C (Consistency) trong ACID thường được xem là khác bản chất so với A, I, D — và nên đặt invariant ở DB hay ở application?
**EN:** Why is the 'C' (Consistency) in ACID often considered fundamentally different from A, I, and D—and which invariants belong in the database vs. application code?

**Trả lời:**
- **C là thuộc tính ở mức ứng dụng, không chỉ của storage engine**: A (Atomicity), I (Isolation), và D (Durability) là cơ chế do database engine trực tiếp thực thi, còn Consistency nghĩa là dữ liệu luôn thỏa mãn các business invariant — database không thể tự hiểu rule nghiệp vụ nếu lập trình viên không khai báo hoặc lập trình đúng.
- **Những invariant BẮT BUỘC nên đặt ở tầng DB**: khóa ngoại (`FOREIGN KEY`), tính duy nhất (`UNIQUE` — ví dụ email, idempotency key), `NOT NULL`, `CHECK` (ví dụ `balance >= 0`), và PostgreSQL `EXCLUDE` constraint (ví dụ chống đặt trùng khung giờ phòng họp) — vì nhiều service/script có thể cùng ghi vào DB và chỉ tầng DB mới chặn được race condition tuyệt đối.
- **Những rule nên giữ ở tầng application**: các quy tắc phức tạp phụ thuộc nhiều nguồn bên ngoài (kiểm tra hạn mức qua payment gateway, workflow phê duyệt nhiều bước, rule thay đổi thường xuyên theo sản phẩm) — nhồi vào stored procedure/trigger dễ làm logic phân tán, khó test và khó version control.
- **Thực hành Senior (Defense in Depth)**: validate sớm ở application để trả lỗi UX thân thiện và giảm round-trip lỗi, đồng thời khóa chặt các bất biến dữ liệu sống còn bằng constraint ở DB để không một bug code hay concurrent request nào có thể làm hỏng dữ liệu lõi.

**Answer (EN):**
- **C is an application-level property, not purely a storage-engine guarantee**: Atomicity, Isolation, and Durability are enforced directly by the database engine, whereas Consistency means preserving domain invariants—the database cannot protect rules it was never told about.
- **Invariants that MUST live in the database**: `UNIQUE` constraints (emails, idempotency keys), `FOREIGN KEY` references, `NOT NULL`, `CHECK` constraints (e.g., `balance >= 0`), and PostgreSQL `EXCLUDE` constraints (e.g., non-overlapping bookings)—because only the database can enforce them atomically across concurrent writers and multiple services.
- **Rules better kept in application code**: multi-step workflows, rules calling external APIs, or rapidly evolving business policies—burying these in triggers or stored procedures makes testing, observability, and deployments far harder.
- **Senior defense-in-depth approach**: validate upfront in application code for clean user-facing errors, and backstop every critical data invariant with database constraints so concurrency bugs or ad-hoc scripts can never corrupt core state.

---

### db-003
<!-- meta: level=senior; tags=database,indexing,b-tree -->
**VI:** Giải thích cấu trúc B-Tree index và tại sao nó phù hợp cho database hơn các cấu trúc khác (ví dụ Hash Table)?
**EN:** Explain B-Tree index structure and why it's better suited for databases than alternatives like hash tables.

**Trả lời chi tiết:**
- **B-Tree (thực chất hầu hết DB dùng B+Tree)**: cấu trúc cây **cân bằng, nhiều nhánh** (không phải nhị phân — mỗi node có thể có hàng trăm con trỏ con tùy page size), dữ liệu được **sắp xếp theo thứ tự key**, mọi leaf node nằm ở **cùng 1 độ sâu** — đảm bảo thời gian tìm kiếm **O(log n)** ổn định bất kể dữ liệu nằm ở đâu trong cây.
- **Tại sao phù hợp với disk-based storage**: mỗi **node của B-Tree được thiết kế khớp với 1 page/block của disk** (thường 4KB-16KB) — khi DB cần đọc 1 node, nó đọc đúng 1 page từ disk (minimize số lần disk I/O, vốn là bottleneck chính của database truyền thống so với CPU/memory). Vì mỗi node chứa rất nhiều key (fanout cao, có thể hàng trăm), cây chỉ cần **độ sâu rất thấp** (3-4 level) để index hàng triệu/tỷ record — tức chỉ cần 3-4 lần đọc disk để tìm 1 record bất kỳ.
- **B+Tree cụ thể (biến thể hầu hết DB dùng — MySQL InnoDB, PostgreSQL)**: chỉ **leaf node mới chứa data pointer** (hoặc chính data với clustered index), các node trung gian chỉ chứa key để định tuyến — và quan trọng nhất: **các leaf node được liên kết tuần tự với nhau** (linked list), cho phép **range query** (`WHERE age BETWEEN 20 AND 30`, `ORDER BY`) quét liên tục cực nhanh mà không cần nhảy ngược lên cây nhiều lần.
- **So với Hash Table**: Hash index cho **O(1)** lookup chính xác theo key đơn (`WHERE id = 5`) — nhanh hơn B-Tree về lý thuyết cho equality lookup, nhưng **không hỗ trợ range query** (`>`, `<`, `BETWEEN`, `ORDER BY`) vì hash function không giữ thứ tự dữ liệu — 2 giá trị gần nhau về giá trị có thể hash ra 2 vị trí hoàn toàn khác nhau, không liên quan. Vì phần lớn truy vấn thực tế (filter theo khoảng, sort, JOIN theo range) cần tính thứ tự, **B-Tree là lựa chọn mặc định phổ biến nhất**; Hash index chỉ dùng khi biết chắc chỉ cần equality lookup (1 số DB như PostgreSQL có hỗ trợ Hash index riêng cho use case này).
- **Trade-off khi tạo quá nhiều index**: mỗi index cần **duy trì đồng bộ** mỗi khi ghi/update/xóa dữ liệu (ghi thêm vào B-Tree của từng index liên quan) — tăng tốc đọc nhưng **làm chậm write** đáng kể nếu table có quá nhiều index không cần thiết; cần cân bằng theo tỷ lệ đọc/viết thực tế của hệ thống.

**Detailed answer (EN):**
- **B-Tree (in practice, most databases use a B+Tree)**: a **balanced, multi-way tree** (not binary—each node can hold hundreds of child pointers depending on page size) where keys are stored in sorted order and all leaf nodes reside at the **same depth**, guaranteeing predictable **O(log n)** lookup time regardless of where a key sits in the tree.
- **Why it fits disk-based storage**: each **B-Tree node is sized to match a single disk page/block** (typically 4KB–16KB)—reading a node corresponds to a single disk page read, minimizing disk I/O (historically the dominant database bottleneck compared to CPU and RAM). Because each node packs many keys (high fanout, often hundreds), the tree stays **very shallow** (3–4 levels) even across millions or billions of rows—meaning only 3–4 disk reads to find any record.
- **B+Tree specifics (used by most RDBMS engines like MySQL InnoDB and PostgreSQL)**: only **leaf nodes hold data pointers** (or the actual row data in a clustered index), while internal nodes store routing keys exclusively. Most importantly, **leaf nodes are linked sequentially** in a linked list, allowing **range queries** (`WHERE age BETWEEN 20 AND 30`, `ORDER BY`) to scan contiguously across leaves at high speed without repeatedly traversing back up the tree.
- **Compared to Hash Tables**: a hash index delivers **O(1)** exact equality lookups on a single key (`WHERE id = 5`)—theoretically faster than a B-Tree for point lookups—but **cannot serve range queries** (`>`, `<`, `BETWEEN`, `ORDER BY`) because hash functions destroy key ordering (two adjacent values hash to completely unrelated buckets). Since most production queries rely on range filters, sorting, or ordered joins, **B-Tree is the universal default**; hash indexes are niche tools reserved for pure equality-only workloads (some databases like PostgreSQL offer dedicated hash indexes for that case).
- **Trade-off of creating too many indexes**: every index must be **updated synchronously** on every insert, update, or delete affecting its columns (modifying each corresponding B-Tree)—accelerating reads at the expense of **slower writes** if a table accumulates redundant or unused indexes. Index design must balance the workload's actual read-to-write ratio.

**Follow-up:**

#### fu-1
**VI:** Composite index (index trên nhiều cột) hoạt động thế nào, và quy tắc chọn thứ tự cột khi thiết kế là gì?
**EN:** How does a composite (multi-column) index work, and what rules govern column ordering?

**Trả lời:**
- **Cấu trúc sắp xếp đa cấp**: composite index `(a, b, c)` sắp xếp các entry theo `a` trước, trong cùng giá trị `a` mới sắp xếp theo `b`, rồi tới `c` — tuân theo quy tắc **leftmost prefix**, nên index dùng hiệu quả cho `(a)`, `(a, b)`, `(a, b, c)` nhưng không tận dụng được B-Tree seek trực tiếp cho query chỉ lọc mỗi `b` hoặc `c`.
- **Quy tắc ESR (Equality → Sort → Range)**: đặt các cột lọc bằng (`=`, `IN`) lên đầu, tiếp theo là cột dùng cho `ORDER BY` (để loại bỏ bước `Sort` tốn kém), và đặt cột lọc khoảng (`>`, `<`, `BETWEEN`) ở cuối — vì ngay sau một điều kiện range trên `a`, dữ liệu của `b` không còn liên tục theo thứ tự trên B-Tree nữa.
- **Độ chọn lọc (selectivity) khi có nhiều cột equality**: nếu mọi truy vấn đều lọc `a = ? AND b = ?`, thứ tự giữa `a` và `b` ít khác biệt về tốc độ lookup đơn thuần; nhưng nếu có thêm query chỉ lọc 1 cột, đặt cột đó lên trước để tái sử dụng chung 1 index thay vì tạo dư thừa.
- **Ngoại lệ Index Skip Scan**: một số engine (MySQL 8+, Oracle, PostgreSQL 18+) có thể dùng Skip Scan khi cột đầu có cardinality cực thấp (ví dụ `gender` hoặc `status` chỉ có 2–3 giá trị), nhưng vẫn chậm hơn đáng kể so với thiết kế đúng thứ tự cột cho workload chính.

**Answer (EN):**
- **Hierarchical sort order**: a composite index on `(a, b, c)` sorts entries by `a`, then by `b` within equal `a` values, then by `c`—following the **leftmost prefix rule**, so it serves lookups on `(a)`, `(a, b)`, and `(a, b, c)`, but cannot perform a direct B-Tree seek when filtering solely on `b` or `c`.
- **The ESR rule (Equality → Sort → Range)**: place equality predicates (`=`, `IN`) first, `ORDER BY` columns next (to avoid an explicit sort step), and range predicates (`>`, `<`, `BETWEEN`) last—once a range predicate matches multiple values of a leading column, subsequent columns are no longer globally ordered in the scanned slice.
- **Ordering multiple equality columns**: if queries always filter `a = ? AND b = ?`, selectivity order matters far less than query reuse—put whichever column is also queried standalone first so one composite index serves both patterns.
- **Skip-scan caveat**: engines like MySQL 8+, Oracle, and recent PostgreSQL releases can sometimes apply an Index Skip Scan when the leading column has very low cardinality (e.g., a 2-value status flag), yet it remains slower than ordering the index for your primary access pattern.

#### fu-2
**VI:** Clustered Index (MySQL InnoDB) khác Heap Table (PostgreSQL) ra sao, và tại sao dùng UUIDv4 làm Primary Key lại gây hại cho InnoDB?
**EN:** How does a Clustered Index (MySQL InnoDB) differ from a Heap Table (PostgreSQL), and why does a random UUIDv4 primary key hurt InnoDB performance?

**Trả lời:**
- **Clustered Index trong InnoDB**: toàn bộ dữ liệu row được lưu trực tiếp tại leaf node của B+Tree Primary Key; mọi **secondary index** không lưu con trỏ vật lý mà lưu **giá trị Primary Key**, nên tra cứu qua secondary index phải đi qua 2 lần duyệt cây (double lookup) nếu không phải covering index.
- **Heap Table trong PostgreSQL**: dữ liệu row lưu không theo thứ tự trong heap pages; cả primary key lẫn secondary index đều là index ngang hàng trỏ tới địa chỉ vật lý `ctid` (page + offset). Đổi lại, khi `UPDATE` đổi vị trí row mà không sửa cột có index, Postgres có tối ưu **HOT (Heap-Only Tuple)** tránh phải cập nhật toàn bộ secondary index.
- **Tác hại của UUIDv4 ngẫu nhiên trên InnoDB**: vì UUIDv4 hoàn toàn ngẫu nhiên, mỗi lệnh `INSERT` chèn vào giữa các leaf page ngẫu nhiên thay vì nối vào cuối cây → gây **page split** liên tục, phân mảnh (fragmentation) làm page chỉ đầy ~50–70%, tăng mạnh random disk I/O và làm phình kích thước mọi secondary index (vì mỗi entry secondary index phải copy thêm 16–36 byte PK).
- **Giải pháp thực tế**: dùng key tăng dần theo thời gian (monotonic) như `BIGINT` auto-increment/Snowflake ID hoặc **UUIDv7 / ULID** (nhúng timestamp ở các bit đầu, lưu dạng `BINARY(16)` hoặc kiểu `uuid` native) để giữ ưu điểm sinh ID phân tán mà vẫn duy trì tính append-only cho B+Tree.

**Answer (EN):**
- **InnoDB Clustered Index**: the table's rows live directly inside the Primary Key B+Tree's leaf pages, and every **secondary index** stores the **Primary Key value** rather than a physical row pointer—meaning non-covering secondary-index queries perform a double B+Tree lookup.
- **PostgreSQL Heap Table**: rows are stored unordered in heap pages, and both primary and secondary indexes point directly to physical tuple locations (`ctid`). When an `UPDATE` does not touch indexed columns and space remains on the same heap page, PostgreSQL's **HOT (Heap-Only Tuple)** optimization avoids updating any indexes at all.
- **Why random UUIDv4 hurts InnoDB**: random inserts land across arbitrary leaf pages instead of appending cleanly at the right edge, triggering constant **page splits**, ~50–70% page fill fragmentation, heavy random I/O (buffer pool thrashing), and bloated secondary indexes since every secondary entry embeds the wide primary key.
- **Better alternatives**: prefer monotonically increasing keys—`BIGINT` sequences, Snowflake IDs, or **UUIDv7 / ULID** (time-ordered prefix stored as native `uuid` or `BINARY(16)`)—to preserve distributed ID generation while keeping B+Tree inserts sequential.

#### fu-3
**VI:** Covering Index (và `INCLUDE` trong PostgreSQL) giúp tăng tốc như thế nào, và tại sao `Index Only Scan` đôi khi vẫn phải đọc Heap?
**EN:** How do Covering Indexes (and PostgreSQL's `INCLUDE` clause) speed up queries, and why does an `Index Only Scan` still hit the heap sometimes?

**Trả lời:**
- **Cơ chế Covering Index**: khi toàn bộ các cột xuất hiện trong `WHERE`, `JOIN`, `ORDER BY`, và `SELECT` đều có mặt sẵn trong index, database có thể trả kết quả trực tiếp từ leaf node của index (`Index Only Scan` / `Using index`) mà không cần thực hiện random I/O quay lại bảng chính (heap fetch).
- **Dùng `INCLUDE` trong PostgreSQL**: cú pháp `CREATE INDEX idx ON orders (customer_id, created_at) INCLUDE (total_amount, status)` đặt các cột payload chỉ ở leaf node mà không đưa vào khóa tìm kiếm ở internal node — giúp giữ fanout cao, giảm độ sâu cây và vẫn hỗ trợ `UNIQUE` chỉ trên các cột key chính.
- **Bẫy Visibility Map trong PostgreSQL**: vì thông tin MVCC (`xmin`/`xmax` để biết row có hiển thị với transaction hiện tại không) chỉ lưu ở heap chứ không lưu trong index, PostgreSQL dựa vào **Visibility Map (VM)**; nếu một heap page vừa bị sửa và chưa được `VACUUM` đánh dấu `all-visible`, `Index Only Scan` vẫn phải đọc heap (`Heap Fetches > 0`), làm mất lợi ích hiệu năng.
- **Trade-off kích thước**: nhồi quá nhiều cột rộng (như `TEXT`, `JSONB`) vào covering index làm phình kích thước index, đẩy các page nóng ra khỏi RAM/shared_buffers và tăng chi phí write — chỉ nên cover cho những truy vấn đọc cực nóng cần tối ưu P99 latency.

**Answer (EN):**
- **How covering works**: when every column referenced in `WHERE`, `JOIN`, `ORDER BY`, and `SELECT` is present in the index, the engine answers the query directly from index leaf pages (`Index Only Scan` in Postgres, `Using index` in MySQL), eliminating expensive random heap lookups.
- **PostgreSQL `INCLUDE` columns**: `CREATE INDEX idx ON orders (customer_id, created_at) INCLUDE (total_amount, status)` stores payload columns only in leaf pages without adding them to internal routing keys—preserving high tree fanout and allowing `UNIQUE` constraints to apply solely to the key columns.
- **PostgreSQL Visibility Map gotcha**: MVCC visibility metadata (`xmin`/`xmax`) lives in the heap, not in index entries, so Postgres consults the **Visibility Map**; if a page was recently modified and `VACUUM` has not yet marked it `all-visible`, the planner still incurs `Heap Fetches`, eroding the speedup.
- **Size and write trade-off**: stuffing wide columns (`TEXT`, `JSONB`) into covering indexes bloats index size, evicts hot pages from RAM, and slows writes—reserve covering indexes for high-QPS, latency-sensitive read paths.

#### fu-4
**VI:** Ngoài B-Tree mặc định, khi nào bạn nên chọn Partial Index, GIN, hoặc BRIN trong PostgreSQL?
**EN:** Beyond the default B-Tree, when should you reach for Partial, GIN, or BRIN indexes in PostgreSQL?

**Trả lời:**
- **Partial Index (`WHERE` trên index)**: chỉ index tập con dữ liệu thực sự hay truy vấn, ví dụ `CREATE INDEX ON jobs (created_at) WHERE status = 'pending'` — giảm kích thước index hàng chục lần, dễ nằm gọn trong RAM và loại bỏ chi phí cập nhật index cho các row đã hoàn tất (lưu ý query phải chứa điều kiện khớp với predicate của partial index).
- **GIN (Generalized Inverted Index)**: tối ưu cho dữ liệu đa giá trị như `JSONB`, mảng (`ARRAY`), và full-text search (`tsvector`), nơi 1 row chứa nhiều key con; đổi lại tốc độ ghi chậm hơn B-Tree nhiều (Postgres dùng `fastupdate` pending list để gom ghi, đôi khi gây spike latency khi list này bị flush).
- **BRIN (Block Range Index)**: thay vì index từng row, BRIN chỉ lưu giá trị `min`/`max` của từng nhóm block liên tiếp — kích thước chỉ vài KB cho bảng hàng trăm GB! Cực kỳ phù hợp cho bảng append-only mà giá trị cột tương quan chặt với thứ tự lưu vật lý (như `created_at` trên bảng event log/time-series), nhưng vô tác dụng nếu dữ liệu bị xáo trộn hoặc update lung tung.
- **Nguyên tắc chọn**: luôn bắt đầu với B-Tree (kết hợp Partial/Expression index khi cần); chỉ chuyển sang GIN cho tìm kiếm cấu trúc lồng/full-text và BRIN cho bảng lịch sử khổng lồ append-only cần tiết kiệm dung lượng đĩa và băng thông ghi.

**Answer (EN):**
- **Partial Indexes**: index only the active subset of rows, e.g., `CREATE INDEX ON jobs (created_at) WHERE status = 'pending'`—shrinking index footprint by orders of magnitude, keeping it memory-resident, and skipping index maintenance on finished rows (queries must include a matching predicate for the planner to use it).
- **GIN (Generalized Inverted Index)**: built for composite values where one row maps to many searchable elements—`JSONB`, arrays, and `tsvector` full-text search; writes are heavier than B-Tree (PostgreSQL buffers them in a `fastupdate` pending list, which can cause occasional latency spikes on flush).
- **BRIN (Block Range Index)**: stores only `min`/`max` summaries per contiguous range of disk blocks—occupying kilobytes for multi-hundred-GB tables. Ideal for massive append-only tables where column values correlate tightly with physical storage order (like `created_at` on audit/time-series logs), but ineffective if rows are scattered.
- **Selection heuristic**: default to B-Tree (augmented with partial or expression indexes), reach for GIN for document/array/text containment queries, and use BRIN for huge append-only historical tables where write overhead and storage size dominate.

---

### db-004
<!-- meta: level=senior; tags=database,transaction,mvcc -->
**VI:** Giải thích 4 Isolation Level (Read Uncommitted, Read Committed, Repeatable Read, Serializable) và các hiện tượng dirty read/non-repeatable read/phantom read chúng ngăn được.
**EN:** Explain the 4 isolation levels and which anomalies (dirty/non-repeatable/phantom read) each prevents.

**Trả lời chi tiết:**
- **3 hiện tượng "bất thường" cần hiểu trước**:
  - **Dirty Read**: transaction A đọc được dữ liệu transaction B **chưa commit** — nếu B sau đó rollback, A đã đọc dữ liệu "không bao giờ thực sự tồn tại".
  - **Non-repeatable Read**: trong cùng 1 transaction, A đọc 1 row 2 lần ở 2 thời điểm khác nhau nhưng ra **2 giá trị khác nhau** vì transaction B đã commit thay đổi row đó ở giữa 2 lần đọc của A.
  - **Phantom Read**: trong cùng 1 transaction, A chạy lại **cùng 1 query range** (`WHERE age > 20`) 2 lần nhưng ra **số lượng row khác nhau** vì B đã insert/delete thêm row thỏa điều kiện đó ở giữa 2 lần query của A (khác Non-repeatable Read: đây là thay đổi về **tập kết quả**, không phải giá trị của 1 row cụ thể).
- **4 Isolation Level (từ yếu tới mạnh nhất, theo chuẩn SQL)**:
  - **Read Uncommitted**: không chống được gì cả — cho phép cả dirty read. Hiếm dùng thực tế vì rủi ro dữ liệu sai cao.
  - **Read Committed** (mặc định của PostgreSQL, Oracle, SQL Server): chỉ đọc dữ liệu đã commit → **ngăn dirty read**, nhưng vẫn có thể gặp non-repeatable read và phantom read.
  - **Repeatable Read** (mặc định của MySQL InnoDB): đảm bảo đọc lại 1 row trong cùng transaction luôn ra cùng giá trị → **ngăn thêm non-repeatable read**. MySQL InnoDB thực tế còn ngăn được **cả phần lớn phantom read** nhờ cơ chế **MVCC (Multi-Version Concurrency Control) + gap lock**, mạnh hơn yêu cầu chuẩn SQL tối thiểu của level này.
  - **Serializable**: mức mạnh nhất — đảm bảo kết quả chạy đồng thời nhiều transaction **tương đương với việc chúng chạy tuần tự lần lượt** (không có bất kỳ anomaly nào) → ngăn hết cả 3 hiện tượng trên, nhưng **đổi lại performance giảm nhiều nhất** (cần lock nhiều hơn hoặc detect + abort transaction xung đột, tăng khả năng deadlock/retry).
- **MVCC (cơ chế hầu hết DB hiện đại dùng để đạt isolation mà không cần lock đọc nặng)**: mỗi transaction thấy 1 **snapshot** dữ liệu tại thời điểm bắt đầu (hoặc từng statement, tùy level), ghi dữ liệu không đè trực tiếp lên version cũ mà tạo **version mới** — cho phép **đọc không cần chờ ghi, ghi không cần chờ đọc** (readers và writers không block nhau) — đây là lý do Read Committed/Repeatable Read trong PostgreSQL/MySQL vẫn có performance tốt hơn nhiều so với dùng lock pessimistic truyền thống cho mọi read.
- **Trade-off thực tế khi chọn level**: level cao hơn (Serializable) **an toàn hơn nhưng chậm hơn, dễ bị abort/retry transaction hơn** khi có conflict; hầu hết ứng dụng thực tế dùng **Read Committed** là đủ (mặc định phổ biến), chỉ nâng lên Repeatable Read/Serializable cho các nghiệp vụ **nhạy cảm về tính nhất quán** (tài chính, giao dịch cần đọc-rồi-ghi phụ thuộc chặt vào giá trị đọc được, ví dụ kiểm tra số dư rồi trừ tiền).

**Detailed answer (EN):**
- **Three concurrency anomalies to understand first**:
  - **Dirty Read**: transaction A reads changes made by transaction B **before B commits**—if B subsequently rolls back, A has relied on data that never actually existed.
  - **Non-repeatable Read**: within the same transaction, A reads the same row twice at different points and gets **two different values** because transaction B committed an update to that row in between.
  - **Phantom Read**: within the same transaction, A executes the **same range query** (`WHERE age > 20`) twice and gets a **different number of rows** because B inserted or deleted rows matching that condition in between (unlike a non-repeatable read, this alters **result-set membership** rather than the value of one existing row).
- **Four Isolation Levels (weakest to strongest, per the SQL standard)**:
  - **Read Uncommitted**: prevents nothing—even dirty reads are permitted. Rarely used in production due to the high risk of reading invalid data.
  - **Read Committed** (default in PostgreSQL, Oracle, SQL Server): reads only committed data → **prevents dirty reads**, while non-repeatable reads and phantom reads can still occur.
  - **Repeatable Read** (default in MySQL InnoDB): ensures re-reading a row within the same transaction returns the same value → **also prevents non-repeatable reads**. In practice, MySQL InnoDB goes further and prevents **most phantom reads** through **MVCC (Multi-Version Concurrency Control) + gap locks**, exceeding the minimum SQL standard requirement for this level.
  - **Serializable**: the strictest level—guarantees that concurrent transactions produce a result **equivalent to executing them serially one after another**, eliminating all three anomalies. The trade-off is the **steepest performance cost** (heavier locking or conflict detection with transaction aborts, increasing deadlock and retry rates).
- **MVCC (how modern databases provide isolation without heavy read locks)**: each transaction observes a consistent **snapshot** of data as of transaction start (or statement start, depending on the isolation level). Writes create **new row versions** rather than overwriting old versions in place, enabling **readers not to block writers and writers not to block readers**. This is why Read Committed and Repeatable Read in PostgreSQL and MySQL achieve far better throughput than traditional pessimistic read locking.
- **Practical trade-offs when choosing a level**: stricter levels (Serializable) offer stronger correctness guarantees but reduce throughput and increase abort/retry rates under contention. Most production systems work well with **Read Committed** (the common default), elevating to Repeatable Read or Serializable only for **consistency-critical operations** (financial flows or read-then-write logic tightly coupled to the read value, such as checking an account balance before deducting funds).

**Follow-up:**

#### fu-1
**VI:** Tại sao MySQL InnoDB ở Repeatable Read vẫn có thể gặp phantom trong trường hợp pha trộn `SELECT` và `UPDATE`/`DELETE` theo range, và Gap Lock giải quyết thế nào?
**EN:** Why can MySQL InnoDB at Repeatable Read still surface phantom rows when mixing `SELECT` with range `UPDATE`/`DELETE`, and how do gap locks handle it?

**Trả lời:**
- **Hai chế độ đọc khác nhau trong InnoDB**: câu lệnh `SELECT` thường dùng **Consistent Read** (đọc snapshot MVCC tạo lúc bắt đầu transaction nên không thấy row mới), trong khi `UPDATE`, `DELETE`, và `SELECT ... FOR UPDATE` buộc phải dùng **Current Read** (đọc phiên bản committed mới nhất để không ghi đè dữ liệu mới).
- **Hiện tượng phantom khi trộn 2 chế độ**: nếu Transaction A chạy `SELECT` thường (thấy 5 row), sau đó Transaction B insert thêm row thứ 6 và commit, rồi A chạy `UPDATE` trên cùng điều kiện range đó → lệnh `UPDATE` (Current Read) sẽ sửa cả row thứ 6 và gán `trx_id` của A lên nó, khiến lần `SELECT` tiếp theo trong chính A đột nhiên thấy row thứ 6 xuất hiện!
- **Cơ chế Gap Lock / Next-Key Lock**: để ngăn phantom khi thực hiện locking read hoặc `UPDATE`/`DELETE` theo range, InnoDB khóa không chỉ bản ghi hiện có (record lock) mà khóa cả **khoảng trống giữa các index key** (gap lock), chặn transaction khác insert row mới vào khoảng range đó cho tới khi commit.
- **Tác dụng phụ cần lưu ý ở production**: Gap Lock không chặn nhau giữa 2 transaction cùng giữ gap lock, nhưng lại chặn lệnh `INSERT` (insert intention lock) của cả hai → đây là nguyên nhân kinh điển gây **deadlock bất ngờ** trên MySQL ở Repeatable Read khi hai transaction cùng kiểm tra/update trên khoảng key chưa tồn tại rồi cùng insert.

**Answer (EN):**
- **Consistent Read vs. Current Read in InnoDB**: plain `SELECT` statements use an MVCC **consistent snapshot** taken at transaction start, whereas `UPDATE`, `DELETE`, and `SELECT ... FOR UPDATE` perform a **current read** of the latest committed state so mutations never clobber recent writes.
- **How a phantom leaks through**: if Transaction A runs a plain `SELECT` (seeing 5 rows), Transaction B inserts a 6th matching row and commits, and A then executes a range `UPDATE` covering that predicate, the `UPDATE`'s current read modifies the 6th row and stamps it with A's transaction ID—causing a subsequent `SELECT` inside A to suddenly see the newly appeared row.
- **How Gap Locks / Next-Key Locks prevent it**: during locking reads or range mutations, InnoDB locks both existing index records and the **gaps between index keys** (next-key locks), blocking concurrent transactions from inserting new rows into the scanned range until commit.
- **Production side effect**: gap locks from two transactions are mutually compatible with each other, yet each blocks the other's insert intention lock—making gap-lock collisions a notorious source of unexpected **deadlocks** under InnoDB Repeatable Read when concurrent transactions lock a missing key range and then insert.

#### fu-2
**VI:** Write Skew là gì? Tại sao Snapshot Isolation (PostgreSQL `Repeatable Read`) không ngăn được Write Skew, và cách xử lý ra sao?
**EN:** What is Write Skew, why does Snapshot Isolation (PostgreSQL `Repeatable Read`) allow it, and how do you prevent it?

**Trả lời:**
- **Định nghĩa Write Skew**: xảy ra khi hai transaction đồng thời đọc cùng một snapshot dữ liệu, kiểm tra một điều kiện chung (invariant), rồi mỗi transaction **cập nhật hai row khác nhau** — không có row nào bị ghi đè trực tiếp, nhưng kết quả gộp sau khi cả hai commit lại vi phạm business rule.
- **Ví dụ kinh điển (bác sĩ trực ca)**: quy định luôn phải có ít nhất 1 bác sĩ trực; hiện có bác sĩ A và B đang trực. Cả hai cùng đọc snapshot thấy `count = 2 >= 2`, rồi A update row của A thành `off` và B update row của B thành `off` → cả 2 commit thành công và còn **0 bác sĩ trực**.
- **Tại sao PostgreSQL `Repeatable Read` để lọt**: Snapshot Isolation chỉ phát hiện xung đột ghi-ghi (**write-write conflict**) trên **cùng một row** (first-committer-wins); khi 2 transaction sửa 2 row rời nhau nhưng phụ thuộc vào tập đọc của nhau (read-write dependency), Snapshot Isolation không chặn.
- **3 cách khắc phục thực tế**: (1) nâng transaction lên mức `SERIALIZABLE` (PostgreSQL dùng SSI phát hiện và abort một bên, app phải retry), (2) dùng **pessimistic locking** (`SELECT ... FOR UPDATE` trên toàn bộ tập row liên quan, hoặc khóa 1 row cha đại diện như `shift_id`), hoặc (3) ràng buộc bằng DB constraint nếu biểu diễn được (ví dụ `EXCLUDE` constraint cho đặt lịch).

**Answer (EN):**
- **What Write Skew is**: two concurrent transactions read the same snapshot, validate a shared invariant, and then **modify disjoint rows**—neither overwrites the other's row directly, yet the combined committed state violates the invariant.
- **Classic on-call doctors example**: policy requires at least one doctor on call; both Alice and Bob are currently on call. Both transactions read `on_call_count = 2`, Alice updates Alice's row to `off`, Bob updates Bob's row to `off`, both commit cleanly, and now **zero doctors** are on call.
- **Why PostgreSQL `Repeatable Read` permits it**: Snapshot Isolation enforces first-committer-wins only on **write-write conflicts targeting the same row**; disjoint writes whose correctness depends on what the other transaction read go undetected.
- **Practical fixes**: (1) run the transaction at `SERIALIZABLE` (PostgreSQL's SSI aborts one side for the app to retry), (2) serialize via explicit locking (`SELECT ... FOR UPDATE` on the relevant rows or a shared parent row such as the `shift` record), or (3) materialize the rule as a database constraint (e.g., an `EXCLUDE` constraint for overlapping bookings).

#### fu-3
**VI:** Cơ chế MVCC của PostgreSQL gây ra Table Bloat và vấn đề `VACUUM` như thế nào?
**EN:** How does PostgreSQL's MVCC design cause Table Bloat, and why are `autovacuum` and long-running transactions critical?

**Trả lời:**
- **Dead tuples từ `UPDATE`/`DELETE`**: trong PostgreSQL, mọi lệnh `UPDATE` thực chất tạo một phiên bản tuple mới và đánh dấu bản cũ là hết hạn (`xmax`), không xóa ngay tại chỗ để các transaction cũ hơn vẫn đọc được snapshot — các phiên bản cũ này trở thành **dead tuples** chiếm dung lượng bảng và index.
- **Vai trò của `autovacuum`**: tiến trình nền `autovacuum` dọn dẹp dead tuples để tái sử dụng không gian trống trong heap/index, cập nhật Visibility Map (quan trọng cho `Index Only Scan`), và **freeze** các `xid` cũ để ngăn thảm họa **Transaction ID Wraparound** (sau ~2 tỷ transaction DB sẽ buộc dừng nhận write để tránh mất dữ liệu).
- **Kẻ thù lớn nhất — giao dịch chạy lâu hoặc `idle in transaction`**: `VACUUM` không thể dọn bất kỳ dead tuple nào mới hơn snapshot của transaction đang mở lâu nhất — chỉ một kết nối bị treo `idle in transaction` vài giờ cũng đủ khiến bảng có tần suất update cao phình to gấp nhiều lần (bloat), làm chậm mọi truy vấn do phải quét toàn page rác.
- **Cách phòng tránh và xử lý**: cấu hình `idle_in_transaction_session_timeout`, theo dõi `n_dead_tup` và tuổi `xid` trong `pg_stat_user_tables`, tinh chỉnh `autovacuum_vacuum_scale_factor` thấp hơn cho bảng lớn hay update; nếu bảng đã bloat nặng, dùng **`pg_repack`** để thu gọn không downtime thay vì `VACUUM FULL` (vì `VACUUM FULL` khóa `ACCESS EXCLUSIVE` toàn bảng).

**Answer (EN):**
- **Dead tuples on every `UPDATE`/`DELETE`**: PostgreSQL implements `UPDATE` as a delete-plus-insert, marking the old row version with `xmax` and leaving it in the heap so older snapshots stay consistent; once no active transaction needs them, those stale versions become **dead tuples** consuming disk and buffer cache.
- **What `autovacuum` does**: it reclaims space from dead tuples for future writes, refreshes the Visibility Map (enabling true `Index Only Scans`), and **freezes** old transaction IDs to prevent **Transaction ID Wraparound** (which forces PostgreSQL to halt writes to protect data integrity).
- **Why long-running transactions cause severe bloat**: `VACUUM` cannot remove dead tuples newer than the oldest open transaction snapshot—a single forgotten `idle in transaction` session left open for hours stalls cleanup across hot tables, causing runaway table and index bloat.
- **Production guardrails**: enforce `idle_in_transaction_session_timeout`, monitor `n_dead_tup` and XID age in `pg_stat_user_tables`, lower per-table `autovacuum_vacuum_scale_factor` on write-heavy tables, and reclaim severe bloat online with **`pg_repack`** instead of `VACUUM FULL` (which takes an `ACCESS EXCLUSIVE` table lock).

#### fu-4
**VI:** Serializable Snapshot Isolation (SSI) trong PostgreSQL khác Two-Phase Locking (2PL) thế nào, và app cần xử lý gì khi dùng `SERIALIZABLE`?
**EN:** How does PostgreSQL's Serializable Snapshot Isolation (SSI) differ from Two-Phase Locking (2PL), and what must application code handle?

**Trả lời:**
- **Không block giữa readers và writers**: khác với 2PL truyền thống (khóa đọc làm chặn ghi và khóa ghi làm chặn đọc), SSI vẫn chạy trên nền tảng MVCC snapshot nên **readers không chặn writers và writers không chặn readers**, giữ concurrency cao hơn nhiều ở workload ít xung đột.
- **Cơ chế phát hiện xung đột bằng `SIRead` lock**: thay vì chặn trước, PostgreSQL theo dõi các khóa predicate nhẹ (`SIRead` locks) trên row/page/index được đọc để tìm chu trình phụ thuộc read-write (rw-antidependency) có nguy cơ tạo ra Write Skew; khi phát hiện cấu trúc nguy hiểm, DB chủ động **abort** một transaction.
- **Bắt buộc phải có vòng lặp retry ở application**: khi chạy ở `SERIALIZABLE`, DB có thể trả lỗi **`SQLSTATE 40001` (`serialization_failure`)** ngay cả ở thời điểm `COMMIT` — ứng dụng phải bắt chính xác mã lỗi này, thực hiện lại toàn bộ transaction từ đầu (kèm exponential backoff + jitter và giới hạn số lần thử), và tránh gọi side effect bên ngoài (như gọi API thanh toán) ở giữa transaction chưa commit.
- **Giới hạn thực tế**: SSI chỉ phát hiện được chu trình trên cơ sở thận trọng nên có thể sinh **false positive abort** (đặc biệt khi thiếu index khiến predicate lock bị nâng cấp lên page/relation level); dùng `BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE READ ONLY DEFERRABLE` cho báo cáo nặng chỉ đọc để chạy an toàn mà không bị abort.

**Answer (EN):**
- **Non-blocking concurrency**: unlike classic Two-Phase Locking (2PL), where read locks block writers and write locks block readers, SSI builds on MVCC snapshots so **readers never block writers and writers never block readers**, sustaining far better throughput under low-to-moderate contention.
- **Conflict detection via `SIRead` predicate locks**: PostgreSQL tracks lightweight non-blocking `SIRead` locks on scanned tuples, pages, or index ranges to spot dangerous read-write antidependency structures (such as Write Skew); when a cycle is possible, it **aborts** one transaction to preserve serializability.
- **Mandatory application retry logic**: under `SERIALIZABLE`, any statement—including `COMMIT`—can fail with **`SQLSTATE 40001` (`serialization_failure`)**. Callers must catch this code, replay the entire transaction with capped exponential backoff + jitter, and keep irreversible external side effects (e.g., third-party payment calls) outside the transaction.
- **Practical tuning notes**: SSI can produce false-positive aborts when missing indexes force coarse page- or table-level predicate locks; for heavy read-only analytics, use `SERIALIZABLE READ ONLY DEFERRABLE` so the query waits once for a safe snapshot and then runs without ever aborting.

---

### db-005
<!-- meta: level=senior; tags=database,schema-design -->
**VI:** So sánh Normalization và Denormalization. Khi nào nên denormalize dữ liệu trong 1 hệ thống thực tế?
**EN:** Compare normalization and denormalization. When should you denormalize?

**Trả lời chi tiết:**
- **Normalization**: tách dữ liệu thành nhiều bảng theo các **Normal Form** (1NF, 2NF, 3NF...) để loại bỏ **data redundancy** (dữ liệu lặp lại nhiều nơi) — mục tiêu chính là đảm bảo **tính nhất quán**: sửa 1 thông tin ở đúng 1 nơi duy nhất, không sợ update sót chỗ nào đó gây dữ liệu mâu thuẫn (ví dụ tên khách hàng chỉ lưu ở bảng `customers`, bảng `orders` chỉ lưu `customer_id` tham chiếu tới, không lặp lại tên khách hàng trong mỗi order).
- **Denormalization**: cố ý **thêm lại dữ liệu trùng lặp** (hoặc gộp bảng) để **giảm số lần JOIN** cần thiết khi đọc — đổi lấy tốc độ đọc nhanh hơn, chấp nhận rủi ro phải đồng bộ dữ liệu trùng ở nhiều nơi khi update (tăng độ phức tạp ghi, tăng rủi ro inconsistency nếu đồng bộ sai).
- **Khi nào nên denormalize trong thực tế**:
  - **Hệ thống đọc nhiều, viết ít** (read-heavy) — ví dụ trang hiển thị danh sách bài viết kèm tên tác giả: nếu mỗi lần hiển thị đều JOIN bảng `authors`, với traffic đọc cực lớn, JOIN liên tục tốn tài nguyên hơn việc lưu sẵn `author_name` trực tiếp trong bảng `posts` (chấp nhận update lại `author_name` ở tất cả post liên quan nếu author đổi tên — việc này hiếm xảy ra so với tần suất đọc).
  - **Cần tối ưu 1 truy vấn cụ thể rất quan trọng/chạy rất thường xuyên** (dashboard, report) mà JOIN nhiều bảng lớn gây chậm — có thể denormalize qua 1 **materialized view** hoặc bảng tổng hợp riêng (pre-aggregate), cập nhật định kỳ hoặc qua trigger/event thay vì tính JOIN real-time mỗi lần.
  - **NoSQL document model** (MongoDB) về bản chất khuyến khích denormalize/embed dữ liệu liên quan trực tiếp vào document để đọc 1 lần là đủ, không cần "JOIN" như SQL (xem mục 4.1, 4.12).
- **Nguyên tắc chung**: bắt đầu với schema **normalized** (ưu tiên nhất quán, tránh bug data trước), chỉ denormalize **có chủ đích, có đo lường** khi xác định rõ bottleneck đọc thực sự tồn tại (qua profiling/EXPLAIN thực tế — xem mục 4.14), không denormalize "phòng trước" khi chưa có bằng chứng cần thiết — đây chính là 1 dạng premature optimization dễ gây nợ kỹ thuật (phải tự đồng bộ nhiều nơi) mà chưa chắc đã cần.

**Detailed answer (EN):**
- **Normalization**: decomposing data into multiple tables according to **Normal Forms** (1NF, 2NF, 3NF, etc.) to eliminate **data redundancy**. Its primary objective is **data consistency**: each fact is stored in a single place, eliminating the risk of partial updates leaving contradictory copies behind (e.g., storing customer names only in `customers`, while `orders` stores `customer_id` rather than duplicating the customer's name on every order).
- **Denormalization**: deliberately **introducing redundant data** (or merging tables) to **reduce the number of JOINs** needed on the read path—trading write simplicity and single-source-of-truth guarantees for faster reads (writes become more complex and risk inconsistency if duplicated copies fall out of sync).
- **When to denormalize in practice**:
  - **Read-heavy, write-light workloads**: e.g., rendering a feed of posts with author names—under massive read traffic, joining `authors` on every request can be far more expensive than storing `author_name` directly on `posts` (accepting the cost of updating `author_name` across a user's posts if they ever change their name, which is rare compared to reads).
  - **Optimizing critical, high-frequency queries** (dashboards, analytics reports) where multi-table JOINs over large tables are too slow—denormalize using a **materialized view** or a pre-aggregated summary table refreshed periodically or via triggers/events instead of computing live JOINs every time.
  - **NoSQL document models** (MongoDB) naturally encourage denormalizing/embedding related data inside the document so a single read fetches everything without SQL-style JOINs (see sections 4.1 and 4.12).
- **Guiding principle**: start with a **normalized** schema (prioritizing consistency and avoiding data-integrity bugs), and denormalize **only deliberately and with measurements** once real profiling or `EXPLAIN` output proves a read bottleneck exists (see section 4.14). Denormalizing preemptively without evidence is premature optimization that introduces synchronization tech debt you may never need.

**Follow-up:**

#### fu-1
**VI:** Materialized View khác View thường thế nào, và vận hành `REFRESH MATERIALIZED VIEW` trên production cần lưu ý gì?
**EN:** How does a Materialized View differ from a regular View, and what operational caveats come with `REFRESH MATERIALIZED VIEW` in production?

**Trả lời:**
- **Lưu trữ và tốc độ đọc**: View thường chỉ là định nghĩa câu query được lưu lại (mỗi lần `SELECT` là chạy lại query gốc), còn Materialized View **lưu vật lý kết quả xuống đĩa** như một bảng thật và có thể đánh index riêng — giảm thời gian đọc báo cáo phức tạp từ hàng giây xuống vài mili-giây.
- **Đánh đổi staleness (độ trễ dữ liệu)**: dữ liệu trong Materialized View không tự cập nhật ngay khi bảng gốc thay đổi mà chỉ phản ánh trạng thái tại lần `REFRESH` gần nhất — phù hợp cho dashboard, analytics, catalog ít đổi, không phù hợp cho số dư tài khoản cần chính xác tức thời.
- **Khóa bảng khi refresh và cách tránh downtime**: lệnh `REFRESH MATERIALIZED VIEW mv` mặc định giữ `ACCESS EXCLUSIVE` lock, chặn toàn bộ `SELECT` đang đọc view suốt thời gian tính lại; trên production phải dùng **`REFRESH MATERIALIZED VIEW CONCURRENTLY mv`** (yêu cầu có ít nhất 1 `UNIQUE` index không chứa `WHERE` trên view) để tính diff ngầm mà không chặn reads.
- **Giới hạn ở quy mô lớn**: ngay cả `CONCURRENTLY` vẫn chạy lại **toàn bộ** query gốc rồi so sánh diff (không phải incremental refresh) nên tốn CPU/I/O khi bảng gốc hàng trăm triệu row; lúc đó nên chuyển sang bảng pre-aggregated cập nhật gia tăng (incremental rollup theo giờ/ngày hoặc qua CDC/streaming).

**Answer (EN):**
- **Physical storage vs. saved SQL**: a regular View is merely a stored query definition re-executed on every read, whereas a Materialized View **persists the computed result set on disk** and supports its own indexes—turning multi-second analytical joins into millisecond lookups.
- **Freshness trade-off**: contents remain frozen as of the last `REFRESH`, making materialized views ideal for dashboards, leaderboards, and reporting where minute- or hour-level staleness is acceptable, but unsuitable for real-time transactional invariants.
- **Avoiding read locks during refresh**: plain `REFRESH MATERIALIZED VIEW` acquires an `ACCESS EXCLUSIVE` lock that blocks all readers until recomputation finishes; in production, always use **`REFRESH MATERIALIZED VIEW CONCURRENTLY`** (which requires a `UNIQUE` index on the view) to compute and apply diffs without blocking reads.
- **Scaling ceiling**: PostgreSQL's built-in refresh still recomputes the **entire** underlying query rather than updating incrementally; once base tables grow huge, switch to incrementally maintained summary tables (e.g., hourly rollups via batch jobs or CDC).

#### fu-2
**VI:** Khi đã chọn denormalize một cột (ví dụ lưu `author_name` trong bảng `posts`), làm sao đồng bộ dữ liệu tin cậy giữa các bảng và phát hiện drift?
**EN:** Once you denormalize a column (e.g., copying `author_name` onto `posts`), how do you keep copies reliably synchronized and catch drift?

**Trả lời:**
- **Cách 1 — Đồng bộ trong cùng transaction (DB trigger hoặc app service)**: cập nhật cả bảng gốc và bản sao trong 1 ACID transaction cho độ nhất quán mạnh, nhưng nếu 1 `author` có hàng trăm nghìn `posts`, lệnh update đồng bộ sẽ giữ hàng trăm nghìn row lock gây nghẽn toàn bộ hệ thống.
- **Cách 2 — Cập nhật bất đồng bộ theo batch (Outbox/Event + worker)**: khi `author` đổi tên, commit nhanh bảng `authors` và phát event (qua Transactional Outbox); background worker cập nhật `posts` theo từng batch nhỏ (ví dụ 1,000 row/lần kèm throttle) — đánh đổi vài giây eventual consistency để bảo vệ latency và lock trên bảng chính.
- **Tư duy thiết kế để giảm fan-out**: phân biệt rõ giữa dữ liệu cần **snapshot lịch sử** (ví dụ `unit_price` hoặc `shipping_address` trên `order_items` — cố tình đóng băng tại thời điểm mua, KHÔNG được đồng bộ lại khi sản phẩm đổi giá!) với dữ liệu thực sự cần đồng bộ liên tục.
- **Kiểm soát drift**: luôn viết job đối soát (reconciliation) định kỳ so sánh bản gốc với bản denormalized (theo `updated_at` gần đây) và báo alert khi phát hiện lệch, đồng thời quy định duy nhất một service/module làm **source of truth** phát sinh cập nhật.

**Answer (EN):**
- **Synchronous updates (same transaction or trigger)**: updating both the source table and duplicated copies in one transaction yields strong consistency, but explodes under high fan-out—if one author owns 200,000 posts, locking and updating all of them synchronously stalls the database.
- **Asynchronous batched propagation (Outbox + worker)**: commit the primary `authors` update fast alongside an outbox event, then let a background worker update `posts` in small throttled batches (e.g., 1,000 rows at a time)—trading brief eventual consistency for predictable latency and minimal lock contention.
- **Distinguish live copies from historical snapshots**: some denormalized fields (like `unit_price` or `billing_address` on `orders`) are intentionally immutable point-in-time snapshots that should **never** be back-propagated when the source entity changes.
- **Detecting and healing drift**: enforce a single write owner as the source of truth and run a periodic reconciliation job over recently modified records to detect and repair mismatches before they silently accumulate.

#### fu-3
**VI:** Cập nhật cột counter denormalized (như `likes_count`, `views_count`) dưới tải ghi cao gặp bottleneck gì và tối ưu thế nào?
**EN:** What bottleneck hits denormalized counter columns (like `likes_count` or `views_count`) under heavy concurrent writes, and how do you solve it?

**Trả lời:**
- **Hot-row lock contention**: khi hàng nghìn user cùng bấm like 1 bài viết viral, mỗi lệnh `UPDATE posts SET likes_count = likes_count + 1 WHERE id = 42` phải xin exclusive row lock trên đúng **1 row duy nhất** — các transaction xếp hàng nối đuôi nhau, làm cạn connection pool và tăng đột biến MVCC dead tuples/bloat trên bảng `posts`.
- **Tách bảng counter hoặc Sharded Counters**: thay vì cập nhật trực tiếp 1 row, tách counter sang bảng `post_counters(post_id, shard_id, count)` với N shard (ví dụ 0..15); mỗi lượt ghi cộng vào một `shard_id` ngẫu nhiên để phân tán contention đi N lần, còn lúc đọc thì `SUM(count)` theo `post_id`.
- **Write buffering / batch flush qua Redis hoặc Queue**: tăng counter nguyên tử trong Redis (`INCRBY` — chạy in-memory cực nhanh) hoặc đẩy event vào Kafka, rồi định kỳ mỗi vài giây gộp delta (`UPDATE ... SET likes_count = likes_count + $delta`) xuống DB — giảm từ hàng nghìn write/giây xuống 1 write mỗi vài giây.
- **Đánh đổi theo độ chính xác nghiệp vụ**: với `views_count`/`likes_count`, eventual consistency qua Redis/batch flush hoàn toàn chấp nhận được; ngược lại, với tồn kho (`inventory`) hoặc số dư ví tiền, không thể chỉ buffer lỏng lẻo mà cần sharded reservation, atomic check constraint, hoặc serialization chặt chẽ.

**Answer (EN):**
- **Hot-row lock serialization**: when thousands of users like a viral post concurrently, every `UPDATE posts SET likes_count = likes_count + 1 WHERE id = 42` contends for an exclusive lock on the **exact same row**, queuing connections, exhausting the pool, and generating heavy MVCC tuple churn on `posts`.
- **Sharded counter rows**: move counts into a dedicated `post_counters(post_id, shard_id, count)` table with `N` shards (e.g., 16 buckets); writes increment a random shard to cut row contention by `N`x, while reads sum across the `N` shards (cached if needed).
- **Write coalescing via Redis or a message queue**: accumulate increments in Redis (`INCRBY`) or a stream, then flush aggregated deltas to PostgreSQL every few seconds in a single `UPDATE`—collapsing thousands of contending row updates into one.
- **Match technique to accuracy requirements**: buffered eventual consistency is ideal for views and likes, whereas strict-accuracy counters (inventory stock, wallet balances) require atomic DB invariants, partitioned stock buckets, or serialized updates.

---

### db-006
<!-- meta: level=senior; tags=database,orm,performance -->
**VI:** N+1 Query Problem là gì? Cho ví dụ cụ thể và 2-3 cách giải quyết.
**EN:** What is the N+1 query problem? Give an example and solutions.

**Trả lời chi tiết:**
- **Hiện tượng**: xảy ra khi code chạy **1 query để lấy danh sách N bản ghi**, rồi với **mỗi bản ghi lại chạy thêm 1 query riêng** để lấy dữ liệu liên quan — tổng cộng **1 + N query** thay vì lý tưởng chỉ cần 1-2 query. Ví dụ ORM điển hình:
  ```js
  const posts = await Post.findAll(); // 1 query lấy N post
  for (const post of posts) {
    post.author = await User.findById(post.authorId); // N query riêng, mỗi post 1 lần
  }
  ```
  Với 100 post, đây là **101 query** tới DB — mỗi query có overhead round-trip network riêng (dù mỗi query tự nó rất nhẹ), tổng latency tăng tuyến tính theo N, rất dễ trở thành bottleneck khi N lớn.
- **Cách 1 — Eager Loading (JOIN ngay từ đầu)**: dùng khả năng ORM hỗ trợ load kèm quan hệ trong **1 câu query duy nhất** (JOIN), ví dụ Sequelize `Post.findAll({ include: User })`, Prisma `prisma.post.findMany({ include: { author: true } })` — chỉ 1 query, DB tự JOIN hiệu quả hơn N round-trip riêng lẻ.
- **Cách 2 — Batch load theo `IN`**: nếu không muốn JOIN (ví dụ dữ liệu liên quan nằm ở service/DB khác, không join trực tiếp được), lấy hết toàn bộ ID liên quan cần trước, rồi chạy **đúng 1 query** `WHERE id IN (...)` thay vì N query riêng:
  ```js
  const posts = await Post.findAll();
  const authorIds = [...new Set(posts.map(p => p.authorId))];
  const authors = await User.findAll({ where: { id: authorIds } }); // 1 query duy nhất
  const authorMap = new Map(authors.map(a => [a.id, a]));
  posts.forEach(p => p.author = authorMap.get(p.authorId));
  ```
  Đây chính là cơ chế **DataLoader** dùng trong GraphQL tự động hóa (xem `backend.md` mục 3.3) — batch + cache trong phạm vi 1 request.
- **Cách 3 — Denormalize nếu phù hợp** (xem mục 4.5): nếu dữ liệu liên quan ít thay đổi và đọc rất nhiều, có thể lưu sẵn 1 phần dữ liệu đó ngay trong bảng chính để tránh cần query/join thêm hoàn toàn.
- **Cách phát hiện N+1 trong thực tế**: bật query logging ở môi trường dev/staging, quan sát số lượng query chạy cho 1 request — nếu số query tăng tuyến tính theo kích thước dataset trả về (test với 10 record rồi test với 100 record, so sánh số query log ra), đó là dấu hiệu rõ ràng của N+1; nhiều ORM (Prisma, Django) có tool/warning tự động cảnh báo pattern này.

**Detailed answer (EN):**
- **The problem**: occurs when application code runs **1 query to fetch a list of N records**, and then issues **1 additional query per record** to fetch associated data—totaling **1 + N queries** instead of ideally 1–2. Classic ORM example:
  ```js
  const posts = await Post.findAll(); // 1 query to fetch N posts
  for (const post of posts) {
    post.author = await User.findById(post.authorId); // N separate queries, one per post
  }
  ```
  For 100 posts, that executes **101 queries** against the database—each carries its own network round-trip overhead (even if each individual query is cheap), causing total latency to grow linearly with N and rapidly becoming a bottleneck as N scales up.
- **Solution 1 — Eager Loading (JOIN upfront)**: use your ORM's relation-loading support to fetch associated records in a **single query** via JOIN—e.g., Sequelize `Post.findAll({ include: User })` or Prisma `prisma.post.findMany({ include: { author: true } })`. Just 1 query, letting the database engine join far more efficiently than N separate round-trips.
- **Solution 2 — Batch Loading with `IN`**: when a JOIN is not desirable (e.g., related data lives in another service/database or you want to avoid JOIN row multiplication), collect all referenced IDs first and execute **a single query** using `WHERE id IN (...)` instead of N separate queries:
  ```js
  const posts = await Post.findAll();
  const authorIds = [...new Set(posts.map(p => p.authorId))];
  const authors = await User.findAll({ where: { id: authorIds } }); // 1 single query
  const authorMap = new Map(authors.map(a => [a.id, a]));
  posts.forEach(p => p.author = authorMap.get(p.authorId));
  ```
  This is the exact mechanism **DataLoader** automates in GraphQL (see `backend.md` section 3.3)—batching and caching within the scope of a single request.
- **Solution 3 — Denormalize where appropriate** (see section 4.5): if related data rarely changes and is heavily read, store a subset of those fields directly on the primary table to avoid extra queries or JOINs altogether.
- **Detecting N+1 in practice**: enable query logging in dev/staging and watch the number of SQL statements issued per request—if query count increases linearly with dataset size (test with 10 records vs. 100 records and compare counts), that is a clear N+1 signal. Many ORMs and frameworks (Prisma, Django, etc.) also provide tooling or warnings to flag this pattern automatically.

**Follow-up:**

#### fu-1
**VI:** Eager loading bằng `JOIN` có phải lúc nào cũng tốt hơn N+1 không — những trường hợp nào `JOIN` lại tệ hơn tách 2 query?
**EN:** Is eager loading via `JOIN` always better than N+1, or are there cases where splitting into separate queries is superior?

**Trả lời:**
- **Phình dữ liệu (row duplication) ở quan hệ 1-nhiều**: nếu 1 `post` (có cột `body` nặng 10KB) có 500 `comments`, `LEFT JOIN` lặp lại toàn bộ cột của `post` trên cả 500 dòng trả về — lãng phí băng thông mạng, bộ nhớ serialization và CPU hydrate object ở ORM.
- **Bùng nổ tích Descartes (Cartesian explosion)**: khi eager-load **từ 2 quan hệ 1-nhiều trở lên cùng lúc** (ví dụ `posts` JOIN `comments` JOIN `tags`), 1 post có 100 comment và 10 tag sẽ tạo ra `100 × 10 = 1,000` dòng trùng lặp trong result set chỉ cho 1 bài viết!
- **Làm hỏng `LIMIT`/`OFFSET` phân trang**: `LIMIT 20` áp lên kết quả sau `JOIN` sẽ cắt ở 20 dòng comment chứ không phải 20 bài viết (một số ORM phải bọc subquery hoặc kéo toàn bộ dữ liệu về RAM để cắt, gây chậm nặng).
- **Chiến lược ưu tiên của Senior**: dùng `JOIN` cho quan hệ `many-to-one` / `one-to-one` (mỗi row cha chỉ khớp tối đa 1 row con); với quan hệ `one-to-many` hoặc nhiều quan hệ song song, tách thành **2–3 query batch `WHERE fk IN (...)`** (ví dụ `selectinload` trong SQLAlchemy, `include` dạng separate queries trong Prisma/Rails `preload`) rồi ghép trong bộ nhớ.

**Answer (EN):**
- **Parent row duplication on 1-to-many joins**: joining a `post` (with a 10KB `body`) against 500 `comments` repeats the entire parent payload 500 times across the wire, wasting DB memory, network bandwidth, and ORM object-hydration CPU.
- **Cartesian explosion across multiple collections**: eager-joining **two or more** 1-to-many associations at once (e.g., `posts` JOIN `comments` JOIN `tags`) multiplies cardinalities—100 comments and 10 tags yield 1,000 redundant rows for a single post.
- **Broken `LIMIT`/`OFFSET` pagination**: SQL `LIMIT 20` caps joined rows rather than parent entities, forcing ORMs to either generate complex subqueries or fetch oversized sets and deduplicate in application memory.
- **Senior rule of thumb**: use `JOIN` eager loading for `many-to-one` and `one-to-one` relations (no row multiplication); for `one-to-many` or multiple collections, prefer **2–3 batched `WHERE fk IN (...)` queries** (e.g., SQLAlchemy `selectinload`, ActiveRecord `preload`, or Prisma's batched `include`) and stitch them in memory.

#### fu-2
**VI:** DataLoader hoạt động bên dưới như thế nào để giải quyết N+1 (đặc biệt trong GraphQL), và có những cạm bẫy gì khi dùng?
**EN:** How does DataLoader work under the hood to eliminate N+1 queries (especially in GraphQL), and what are its main pitfalls?

**Trả lời:**
- **Cơ chế batching theo event-loop tick**: khi nhiều resolver cùng gọi `userLoader.load(id)` trong một chu kỳ thực thi (microtask / `process.nextTick`), DataLoader không bắn query ngay mà gom toàn bộ ID lại, loại trùng (deduplicate), rồi gọi hàm `batchLoadFn(keys)` **đúng 1 lần** bằng `WHERE id IN (...)` và map kết quả trả về đúng thứ tự mảng `keys` đầu vào.
- **Per-request caching (memoization)**: trong cùng một request, nếu 20 bài viết cùng có `authorId = 7`, DataLoader chỉ truy vấn DB một lần cho ID `7` và trả lại cùng Promise cho các lần gọi sau.
- **Cạm bẫy bảo mật & stale data nếu dùng singleton toàn cục**: TUYỆT ĐỐI phải khởi tạo **DataLoader mới cho mỗi HTTP request** (trong request context); dùng chung 1 instance toàn cục giữa các request sẽ làm cache phình bộ nhớ vô hạn, trả dữ liệu cũ và nghiêm trọng hơn là **rò rỉ dữ liệu giữa các user có quyền khác nhau**.
- **Rủi ro batch quá lớn và thứ tự trả về**: luôn đặt `maxBatchSize` (ví dụ 100–500) để tránh câu `WHERE id IN (...)` hàng chục nghìn phần tử vượt giới hạn parameter của DB hoặc tạo query plan tệ; ngoài ra hàm `batchLoadFn` bắt buộc trả mảng có **cùng độ dài và đúng thứ tự** với `keys` (điền `null`/`Error` cho ID không tồn tại), nếu không DataLoader sẽ gán nhầm dữ liệu giữa các record.

**Answer (EN):**
- **Event-loop tick coalescing**: when parallel resolvers call `userLoader.load(id)` within the same tick/microtask frame, DataLoader queues the keys, deduplicates them, fires `batchLoadFn(keys)` **once** with `WHERE id IN (...)`, and resolves each caller's promise in the exact input key order.
- **In-request memoization**: repeated lookups for the same key within a single request (e.g., 20 posts sharing `authorId = 7`) return the cached Promise without hitting the database again.
- **Never share a DataLoader across requests**: always instantiate fresh loaders per HTTP request in the GraphQL/request context—a global singleton causes unbounded memory leaks, stale reads, and dangerous **cross-user data leaks** across authorization boundaries.
- **Batch-size and ordering gotchas**: configure `maxBatchSize` (e.g., 100–500) to avoid huge `IN (...)` parameter lists degrading query plans, and ensure `batchLoadFn` returns an array matching `keys` in **both length and order** (inserting `null` or an `Error` for missing IDs) so records never get misassigned.

#### fu-3
**VI:** Làm sao phát hiện và chặn sớm lỗi N+1 tự động trong CI và trên môi trường production?
**EN:** How do you automatically catch and prevent N+1 query regressions in CI and production?

**Trả lời:**
- **Tắt implicit lazy loading ở tầng ORM**: bật chế độ strict/prevent-lazy-loading (ví dụ `preventLazyLoading()` trong Laravel, `strict_loading` trong Rails, `raiseload` trong SQLAlchemy) ở môi trường dev/test để bất kỳ truy cập quan hệ nào chưa được preload đều ném exception ngay lập tức.
- **Query-count assertion trong integration test**: viết test với 2 kích thước dữ liệu (ví dụ 2 record và 20 record) và khẳng định **số lượng SQL query không tăng theo N** (constant query count), hoặc đặt ngưỡng tối đa số query cho mỗi endpoint quan trọng ngay trong pipeline CI.
- **Giám sát production bằng distributed tracing & `pg_stat_statements`**: bật OpenTelemetry DB instrumentation để nhìn rõ biểu đồ waterfall có hàng chục span SQL lặp lại y hệt trong 1 trace; kết hợp `pg_stat_statements` lọc các normalized query có `calls` cực cao nhưng `rows / calls ≈ 1` (dấu hiệu điển hình của N+1 lookup theo ID).
- **Phân tách ranh giới dữ liệu rõ ràng**: ưu tiên dùng explicit repository/DTO query chọn đúng cột cần thiết thay vì truyền trực tiếp ORM entity sống (attached entity) vào tầng view/serializer — nơi lập trình viên rất dễ vô tình chạm vào thuộc tính lazy-loaded trong vòng lặp.

**Answer (EN):**
- **Disable implicit lazy loading in non-prod**: turn on ORM strict modes (e.g., SQLAlchemy `raiseload`, Rails `strict_loading`, Laravel `preventLazyLoading()`) in dev and test so accessing an unloaded association fails loudly instead of silently firing queries.
- **Constant-query-count CI tests**: seed an endpoint with 2 records vs. 20 records in integration tests and assert that total SQL statements remain **constant** (independent of `N`), catching N+1 regressions before code merges.
- **Production observability**: inspect OpenTelemetry traces for comb-like waterfalls of identical SQL spans inside one request, and query `pg_stat_statements` for normalized statements with high `calls` and `rows / calls ≈ 1`—a classic N+1 fingerprint.
- **Avoid leaking live ORM entities into serializers**: fetch explicit DTOs/projections at the data layer rather than passing lazy-proxy ORM entities into templates or JSON serializers where loops accidentally trigger hidden round-trips.

---

### db-007
<!-- meta: level=senior; tags=caching,redis,system-design -->
**VI:** So sánh 3 chiến lược caching: Cache-Aside, Write-Through, Write-Behind. Trade-off của từng loại?
**EN:** Compare Cache-Aside, Write-Through, and Write-Behind caching strategies.

**Trả lời chi tiết:**
- **Cache-Aside (Lazy Loading)** — phổ biến nhất trong thực tế:
  - Đọc: app check cache trước → nếu **hit**, trả ngay; nếu **miss**, đọc từ DB rồi **tự ghi** kết quả vào cache trước khi trả về.
  - Viết: app ghi **trực tiếp vào DB**, rồi **xóa (invalidate)** cache key liên quan (không ghi thẳng vào cache) — lần đọc sau sẽ miss và tự load lại bản mới nhất từ DB vào cache.
  - **Ưu điểm**: đơn giản, cache chỉ chứa data thực sự được đọc (không cache thừa data ít dùng), cache layer có thể chết mà app vẫn chạy được (chỉ chậm hơn, fallback về DB). **Nhược điểm**: lần đọc đầu tiên sau mỗi lần invalidate luôn chậm (cache miss), và có **race condition nhỏ** giữa lúc invalidate cache và ghi DB nếu không cẩn thận thứ tự.
- **Write-Through**: mọi lần viết đều ghi **đồng thời vào cache và DB** (ghi cache trước hoặc cùng lúc, coi là hoàn tất khi cả 2 đã ghi) — đảm bảo cache **luôn đồng bộ** với DB ngay sau mỗi write, không có khoảng trống nào dữ liệu cache cũ. **Nhược điểm**: mỗi write chậm hơn (phải chờ ghi cả 2 nơi), và cache có thể chứa nhiều data **chưa từng được đọc lại** (tốn memory cache cho data không cần thiết) nếu pattern đọc không khớp hoàn toàn với pattern viết.
- **Write-Behind (Write-Back)**: app ghi vào **cache trước**, trả response ngay (nhanh), rồi cache **tự động** (bất đồng bộ, theo batch hoặc định kỳ) ghi dữ liệu xuống DB sau. **Ưu điểm**: viết cực nhanh (giảm tải DB đáng kể vì nhiều write nhỏ được batch lại thành ít write lớn hơn xuống DB). **Nhược điểm lớn nhất**: **rủi ro mất dữ liệu** nếu cache crash **trước khi** kịp flush xuống DB — chỉ nên dùng khi chấp nhận được rủi ro này (ví dụ dữ liệu không quá quan trọng, hoặc có thêm cơ chế durability riêng cho cache như AOF của Redis) hoặc khi độ trễ ghi là ưu tiên tuyệt đối hơn độ an toàn dữ liệu.
- **Lựa chọn thực tế**: **Cache-Aside** là default an toàn và đơn giản nhất cho hầu hết use case (profile user, config, kết quả query hay dùng lại). **Write-Through** phù hợp khi cần đảm bảo cache luôn fresh tuyệt đối ngay sau write và không chấp nhận stale dù 1 khoảnh khắc ngắn. **Write-Behind** chỉ nên dùng cho hệ thống chịu được mất mát nhỏ để đổi lấy throughput ghi cực cao (ví dụ đếm view count, analytics không cần chính xác tuyệt đối từng đơn vị).

**Detailed answer (EN):**
- **Cache-Aside (Lazy Loading)** — the most common strategy in production:
  - Read path: the application checks the cache first → on a **hit**, return immediately; on a **miss**, read from the DB and **write the result into the cache** before returning it.
  - Write path: the application writes **directly to the DB**, then **invalidates (deletes)** the related cache key (rather than updating the cache in place)—the next read misses and lazily reloads fresh data from the DB.
  - **Pros**: simple to implement, caches only data that is actually requested (no wasted space on unused data), and remains resilient if the cache fails (the app stays up, falling back to the DB with higher latency). **Cons**: the first read after every invalidation pays a cache-miss penalty, and there is a small **race condition window** between DB writes and cache invalidation if sequencing is not handled carefully.
- **Write-Through**: every write updates **both the cache and the DB synchronously** (considered complete only after both succeed)—guaranteeing the cache is **always in sync** with the DB immediately after every write, with no staleness window. **Cons**: slower writes (must wait for both stores), and the cache may accumulate data that is **never read again** (wasting cache memory when write patterns do not match read patterns).
- **Write-Behind (Write-Back)**: the application writes **to the cache first** and returns immediately (low latency), while the cache **asynchronously** flushes writes to the DB later (in batches or periodically). **Pros**: extremely fast writes and significantly lower DB load because multiple small writes are coalesced into fewer bulk writes. **Biggest con**: **risk of data loss** if the cache crashes **before** flushing pending writes to the DB—viable only when such loss is tolerable (e.g., non-critical data, or mitigated with cache durability like Redis AOF) or when write latency strictly outweighs durability.
- **Practical choice**: **Cache-Aside** is the safest, simplest default for most use cases (user profiles, configuration, repeated query results). **Write-Through** fits scenarios requiring strict post-write cache freshness with zero tolerance for transient staleness. **Write-Behind** should be reserved for systems that can accept minor data loss in exchange for extreme write throughput (e.g., view counters or analytics that do not require exact-to-the-unit precision).

**Follow-up:**

#### fu-1
**VI:** Cache invalidation trong hệ thống nhiều instance có những vấn đề gì, và race condition trong Cache-Aside xảy ra thế nào?
**EN:** What challenges arise with cache invalidation across multiple instances, and how does the Cache-Aside stale-data race condition occur?

**Trả lời:**
- **Lệch trạng thái giữa local cache của nhiều instance**: nếu mỗi app server giữ in-memory cache (L1) riêng, lệnh invalidate trên instance A không tự lan sang B và C → nên mặc định dùng **shared cache** (Redis tập trung); chỉ thêm L1 local cache cho dữ liệu cực nóng ít đổi kèm Redis Pub/Sub broadcast invalidate và TTL ngắn làm lưới an toàn.
- **Thứ tự trong Cache-Aside — cập nhật DB trước hay xóa cache trước?**: luôn **cập nhật DB trước rồi mới xóa cache**; nếu xóa cache trước rồi mới ghi DB, một request đọc đến đúng giữa hai bước sẽ đọc dữ liệu cũ từ DB và ghi ngược giá trị cũ đó lại vào cache ngay trước khi write commit.
- **Race condition hiếm nhưng có thật ngay cả khi ghi DB trước**: (1) Reader bị cache miss và đọc giá trị cũ `v1` từ DB, (2) Writer ghi `v2` vào DB và xóa cache, (3) Reader bị chậm mạng lúc này mới ghi `v1` vào cache → cache giữ giá trị cũ tới khi hết TTL! Xác suất nhỏ vì DB write thường chậm hơn cache write, nhưng vẫn xảy ra dưới tải cao.
- **Biện pháp giảm thiểu ở mức Senior**: luôn đặt **TTL hợp lý** để giới hạn thời gian stale tối đa; với dữ liệu nhạy cảm, dùng **delayed double-delete** (xóa cache lần 2 sau vài trăm ms), gắn **monotonic version/timestamp** trong cache (dùng Lua script chỉ cho phép ghi đè nếu `new_version >= cached_version`), hoặc đồng bộ invalidate qua CDC/WAL (Debezium).

**Answer (EN):**
- **Per-instance cache divergence**: local in-memory (L1) caches do not automatically synchronize across horizontally scaled app servers—default to a **shared cache** (Redis), and if L1 caching is required for ultra-hot reads, pair it with Redis Pub/Sub invalidation broadcasts plus a short TTL fallback.
- **Why DB-write-then-cache-delete beats delete-first**: deleting the cache before updating the DB leaves a wide window where a concurrent reader misses, loads the old DB value, and repopulates stale data right before the write commits.
- **The subtle Cache-Aside race condition**: even when updating the DB first, a slow reader that missed earlier (reading old value `v1`) can stall and write `v1` into the cache *after* a concurrent writer commits `v2` and deletes the key—leaving stale data cached until expiry.
- **Senior mitigations**: always enforce a bounded **TTL**; for stricter freshness, combine version-checked cache writes (a Redis Lua script accepting writes only when `new_version >= current_version`), delayed double-delete, or WAL-driven invalidation via CDC.

#### fu-2
**VI:** Phân biệt và nêu cách chống 3 lỗi kinh điển của hệ thống cache: Cache Stampede (Thundering Herd), Cache Penetration, và Cache Avalanche?
**EN:** Explain the three classic cache failure modes—Cache Stampede (Thundering Herd), Cache Penetration, and Cache Avalanche—and how to defend against each.

**Trả lời:**
- **Cache Stampede (Hot Key Expiration / Thundering Herd)**: một key cực nóng (ví dụ trang chủ flash sale) vừa hết TTL khiến hàng nghìn request đồng thời bị cache miss và lao thẳng vào DB tính lại cùng một truy vấn → **Khắc phục**: dùng **singleflight / request coalescing** trong từng instance kết hợp **distributed mutex** (chỉ 1 request đi đọc DB, các request khác chờ hoặc đọc bản stale), hoặc **probabilistic early expiration / background refresh** làm mới key trước khi hết hạn.
- **Cache Penetration (truy vấn key không tồn tại)**: traffic hoặc tấn công cố tình hỏi liên tục các ID không tồn tại trong cả cache lẫn DB → mọi request đều xuyên thẳng xuống DB → **Khắc phục**: validate input chặt (format ID), **cache cả giá trị null/rỗng** với TTL ngắn (ví dụ 30–60 giây), và đặt **Bloom Filter** trước tầng DB để loại ngay các key chắc chắn không tồn tại.
- **Cache Avalanche (đổ sập hàng loạt)**: hàng loạt key hết hạn cùng một thời điểm (ví dụ cùng nạp lúc 00:00 với TTL cố định 1 giờ) hoặc cả cụm Redis bị down khiến toàn bộ traffic dồn xuống DB làm sập DB theo hiệu ứng domino → **Khắc phục**: thêm **random jitter vào TTL** (`base_ttl + random(0, 20%)`), triển khai Redis HA (Sentinel/Cluster), và bọc đường gọi DB bằng **circuit breaker / rate limiter** kèm fallback hoặc stale-while-revalidate.
- **Tư duy thiết kế chung**: luôn xem cache là lớp tối ưu có thể lỗi bất cứ lúc nào và kiểm thử khả năng chịu tải của DB (load test kịch bản cold cache) để tránh phụ thuộc mù quáng vào tỷ lệ cache hit 99%.

**Answer (EN):**
- **Cache Stampede (Thundering Herd)**: a single hot key expires and thousands of concurrent requests miss simultaneously, hammering the DB with identical queries. **Defenses**: coalesce in-flight requests via **singleflight** or a distributed lock (one worker rebuilds while others wait or serve stale), or refresh hot keys asynchronously via **probabilistic early expiration**.
- **Cache Penetration**: queries repeatedly request non-existent IDs (bugs or malicious scraping), bypassing the cache every time and hitting the DB. **Defenses**: strict input validation, **negative (null) caching** with a short TTL (e.g., 30–60s), and a **Bloom filter** to reject definitely absent keys cheaply.
- **Cache Avalanche**: masses of keys expire simultaneously (uniform TTLs loaded together) or the Redis cluster fails, slamming the DB with 100% of read traffic and triggering cascading failure. **Defenses**: add **random TTL jitter** (`base_ttl + random(0, 20%)`), deploy HA Redis (Sentinel/Cluster), and protect the DB with **circuit breakers, rate limits, and stale-while-revalidate** fallbacks.
- **Resilience mindset**: treat the cache as an accelerator rather than a guaranteed shield—load-test cold-cache recovery and ensure DB connection pools degrade gracefully instead of collapsing.

#### fu-3
**VI:** Trong Cache-Aside, tại sao khi ghi dữ liệu ta thường chọn **xóa (delete)** cache key thay vì **cập nhật (update)** thẳng giá trị mới vào cache?
**EN:** In Cache-Aside, why is it usually safer to **delete (invalidate)** the cache key on writes rather than **updating** it in place?

**Trả lời:**
- **Tránh ghi đè ngược thứ tự (out-of-order concurrent writes)**: nếu Request A ghi `v1` vào DB rồi Request B ghi `v2` vào DB, nhưng vì trễ mạng lệnh cập nhật cache của B chạy trước A → DB lưu `v2` còn cache bị A ghi đè lại `v1` và giữ sai vĩnh viễn cho tới khi hết TTL! Nếu cả hai chỉ **xóa** key, lần đọc tiếp theo chắc chắn nạp đúng `v2` từ DB.
- **Tránh lãng phí tính toán và RAM cho dữ liệu ít đọc (lazy loading)**: nếu 1 entity bị cập nhật 20 lần liên tiếp mà không có ai đọc giữa chừng, việc update cache (nhất là với payload tổng hợp phải join nhiều bảng) vừa tốn CPU tính toán thừa vừa chiếm bộ nhớ cache vô ích.
- **Đơn giản hóa logic khi 1 ghi ảnh hưởng nhiều cache key**: một thao tác update có thể làm mất hiệu lực nhiều view/danh sách khác nhau; xóa key giúp logic ghi gọn nhẹ thay vì phải dựng lại toàn bộ các cache payload phức tạp ngay trên đường ghi.
- **Khi nào nên update trực tiếp thay vì xóa**: với các key cực nóng (hot key) mà việc xóa đi sẽ lập tức gây Cache Stampede nặng, có thể update thẳng vào cache nhưng phải đi kèm **cơ chế so sánh version** (chỉ ghi nếu `version` mới hơn) hoặc thực hiện qua pipeline CDC tuần tự theo WAL.

**Answer (EN):**
- **Prevents out-of-order write corruption**: if Request A commits `v1` to the DB and Request B commits `v2`, a brief network delay can let B update the cache first and A overwrite it with stale `v1`—permanently diverging from the DB until TTL expiry. Deleting the key lets the next read cleanly load `v2`.
- **Avoids wasted compute and memory**: if a record is updated 20 times before anyone reads it—especially when the cached object is an expensive multi-table aggregate—recomputing and caching on every write wastes CPU and cache RAM.
- **Simpler write path**: one database mutation often affects multiple derived cache keys; invalidating keys keeps the write path fast and decoupled from read-model assembly.
- **When in-place updates make sense**: for ultra-hot keys where invalidation would trigger a stampede, updating the cache directly is viable—provided updates are serialized (e.g., via CDC) or guarded by **monotonic version checks** so older writes cannot overwrite newer ones.

#### fu-4
**VI:** Khi có cả Redis cache lẫn Read Replica phía sau, chuyện gì xảy ra nếu cache miss ngay sau khi ghi lại đọc trúng replica đang bị lag?
**EN:** When Redis sits in front of a Primary-Replica database, what happens if a cache miss right after a write reads from a lagging read replica?

**Trả lời:**
- **Kịch bản lỗi (stale cache poisoning)**: Writer ghi `v2` vào Primary và xóa cache key; ngay mili-giây sau một Reader bị cache miss, câu `SELECT` được định tuyến sang Read Replica đang lag 200ms nên đọc ra giá trị cũ `v1`, rồi **nạp `v1` vào lại Redis** với TTL dài (ví dụ 10 phút) — biến độ lag 200ms thành dữ liệu sai kéo dài 10 phút!
- **Giải pháp 1 — Đọc từ Primary khi nạp lại cache (cache-fill from primary)**: với những key có TTL dài hoặc yêu cầu nhất quán cao, đường cache-miss nên đọc từ Primary (vì tỷ lệ miss nhỏ so với tổng traffic đọc, Primary vẫn chịu tốt), trong khi các truy vấn đọc không nạp cache có thể dùng replica.
- **Giải pháp 2 — Định tuyến theo cửa sổ ghi gần nhất hoặc LSN/GTID**: lưu một dấu vết ngắn (sticky token hoặc LSN commit trên Redis/cookie trong vài giây sau write) để ép các lượt đọc của chính user hoặc key vừa sửa đi vào Primary, hoặc chờ replica đuổi kịp LSN trước khi đọc.
- **Giải pháp 3 — Invalidate qua CDC đọc từ Replica/WAL**: thay vì app xóa cache ngay lúc Primary commit, dùng consumer lắng nghe replication stream (hoặc chỉ xóa cache sau khi thay đổi đã áp dụng tới replica) kết hợp TTL ngắn để đảm bảo bản ghi nạp lại không bao giờ cũ hơn bản vừa commit.

**Answer (EN):**
- **Stale cache poisoning scenario**: a writer commits `v2` to the Primary and invalidates Redis; milliseconds later, a reader misses, gets routed to a Read Replica lagging by 200ms, fetches stale `v1`, and **writes `v1` back into Redis** with a 10-minute TTL—turning a 200ms replication lag into 10 minutes of stale reads.
- **Fix 1 — Fill cache misses from the Primary**: because cache misses represent a small fraction of total read traffic when hit rates are high, routing cache-population queries to the Primary guarantees fresh data without overloading it.
- **Fix 2 — Write-window pinning or LSN/GTID tracking**: record a short-lived marker (or the commit LSN) per modified key/session so reads within the replication-lag window route to the Primary or wait until the replica catches up to that LSN.
- **Fix 3 — Replication-aware invalidation**: trigger cache invalidation from a downstream CDC/replication consumer once replicas have applied the change, paired with bounded TTLs as a safety net.

---

### db-008
<!-- meta: level=senior; tags=redis,caching,data-structures -->
**VI:** Redis hỗ trợ những data type nào, và mỗi loại phù hợp với use case gì?
**EN:** What data types does Redis support, and what use case fits each?

**Trả lời chi tiết:**
- **String**: loại cơ bản nhất, dùng cho cache giá trị đơn giản (session data serialize JSON, counter dùng `INCR`/`DECR` atomic — hữu ích cho rate limiting/view count mà không lo race condition vì Redis single-threaded xử lý command tuần tự).
- **Hash**: giống object/dictionary, lưu nhiều field-value trong 1 key — phù hợp lưu 1 entity có nhiều thuộc tính (ví dụ user profile) mà muốn **đọc/sửa riêng từng field** mà không cần serialize/deserialize toàn bộ object mỗi lần như String (tiết kiệm bandwidth khi chỉ cần update 1 field nhỏ).
- **List**: danh sách có thứ tự, hỗ trợ push/pop ở 2 đầu hiệu quả (`LPUSH`/`RPUSH`, `LPOP`/`RPOP`) — phù hợp làm **queue đơn giản** (task queue nhẹ) hoặc lưu feed/timeline gần đây theo thứ tự thời gian.
- **Set**: tập hợp giá trị **không trùng, không thứ tự** — phù hợp kiểm tra membership nhanh (user đã like post chưa), và hỗ trợ các phép toán tập hợp hiệu quả (intersection/union/difference — ví dụ tìm bạn chung giữa 2 user).
- **Sorted Set (ZSet)**: giống Set nhưng mỗi member có 1 **score** để sắp xếp — cực kỳ hữu dụng cho **leaderboard** (ranking theo điểm), hoặc chính là cấu trúc dùng để triển khai **Sliding Window rate limiting** (xem `backend.md` mục 3.7, score = timestamp) nhờ khả năng query range theo score hiệu quả (`ZRANGEBYSCORE`).
- **Stream**: cấu trúc log-based (giống thu nhỏ của Kafka) hỗ trợ consumer group, dùng cho use case event streaming/message queue nhẹ ngay trong Redis mà không cần hệ thống messaging riêng.
- **Bitmap/HyperLogLog**: cấu trúc chuyên biệt tiết kiệm memory cực cao — Bitmap cho tracking trạng thái boolean theo số lượng lớn (user online/offline theo ngày), HyperLogLog cho **đếm xấp xỉ** số lượng giá trị unique cực lớn (unique visitor/ngày) chỉ với vài KB memory cố định, đổi lại sai số nhỏ (~0.81%) — phù hợp khi không cần đếm tuyệt đối chính xác nhưng dataset quá lớn để lưu đủ Set thật.
- **Lưu ý về persistence**: Redis vốn là in-memory, nhưng hỗ trợ **RDB** (snapshot định kỳ) và **AOF** (append-only log mọi write command, giống WAL) để không mất dữ liệu hoàn toàn khi restart — cấu hình persistence phù hợp quan trọng nếu dùng Redis không chỉ như cache thuần (có thể mất, build lại từ DB) mà như 1 phần nguồn dữ liệu chính (cần durability).

**Detailed answer (EN):**
- **String**: the simplest type—used for caching basic values (JSON-serialized session payloads) and atomic counters via `INCR`/`DECR` (ideal for rate limiting or view counters without race conditions, since Redis executes commands sequentially on a single thread).
- **Hash**: an object/dictionary structure storing multiple field-value pairs under one key—well suited for multi-attribute entities (e.g., user profiles) where you want to **read or update individual fields** without serializing/deserializing the entire object like a String (saving bandwidth when modifying a single small field).
- **List**: an ordered list supporting fast push/pop operations at both ends (`LPUSH`/`RPUSH`, `LPOP`/`RPOP`)—great for **lightweight task queues** or storing recent chronological feeds/timelines.
- **Set**: an **unordered collection of unique values**—ideal for fast membership checks (has this user already liked this post?) and efficient set operations like intersection, union, and difference (e.g., finding mutual friends between two users).
- **Sorted Set (ZSet)**: like a Set, except each member carries a **score** used to maintain order—indispensable for **leaderboards** (ranking by score) and for implementing **Sliding Window rate limiting** (see `backend.md` section 3.7, using timestamp as the score) thanks to fast score-range queries (`ZRANGEBYSCORE`).
- **Stream**: an append-only log structure (similar to a lightweight Kafka) supporting consumer groups—useful for lightweight event streaming and message queuing directly inside Redis without deploying a separate messaging broker.
- **Bitmap / HyperLogLog**: specialized, ultra-memory-efficient data structures—Bitmaps track large-scale boolean states (e.g., daily user online/active flags), while HyperLogLog provides **approximate unique counts** over massive datasets (e.g., daily unique visitors) in just a few KB of fixed memory with a tiny ~0.81% error rate—ideal when exact counts are unnecessary and storing a full Set would consume far too much RAM.
- **Persistence considerations**: although Redis is in-memory, it supports **RDB** (periodic snapshots) and **AOF** (append-only file logging every write command, analogous to a WAL) so data survives restarts. Configuring persistence appropriately is critical whenever Redis is used as part of your primary data store (requiring durability) rather than purely as a disposable cache rebuildable from the database.

**Follow-up:**

#### fu-1
**VI:** Redis chạy single-threaded cho việc xử lý command — tại sao vẫn đạt throughput rất cao, và những thao tác nào sẽ làm treo (block) luồng này trên production?
**EN:** Since Redis executes commands on a single thread, how does it achieve massive throughput, and which operations can fatally block that thread in production?

**Trả lời:**
- **Vì sao vẫn cực nhanh**: toàn bộ dữ liệu nằm trên RAM (tránh disk I/O trên đường xử lý lệnh), sử dụng I/O multiplexing (`epoll`/`kqueue`) xử lý hàng chục nghìn kết nối đồng thời, cấu trúc dữ liệu tối ưu sẵn (ziplist/listpack, skiplist, dict), và **không tốn chi phí lock/context-switch** giữa các CPU thread.
- **Multi-threaded I/O từ Redis 6+**: Redis bổ sung các I/O thread riêng chỉ để đọc/parse network packet và ghi response song song khi băng thông mạng thành nút thắt, nhưng phần thực thi command logic cốt lõi vẫn giữ single-thread để bảo toàn tính nguyên tử đơn giản.
- **Các lệnh O(N) nguy hiểm gây treo toàn bộ Redis**: `KEYS *` (phải thay bằng `SCAN` theo cursor), `SMEMBERS`/`HGETALL`/`LRANGE 0 -1` trên big key hàng trăm nghìn phần tử, `FLUSHALL`/`FLUSHDB` không kèm `ASYNC`, `DEL` trên big key (nên thay bằng **`UNLINK`** để giải phóng bộ nhớ bất đồng bộ ở background thread), và Lua script chạy vòng lặp nặng.
- **Cách giám sát và phòng ngừa**: bật `SLOWLOG` để bắt lệnh chậm (>10ms), dùng `redis-cli --bigkeys` / `--memkeys` rà soát big key định kỳ, và tách workload nặng (như queue/analytics) khỏi cụm Redis phục vụ cache latency-sensitive.

**Answer (EN):**
- **Why single-threaded execution is blazing fast**: all data lives in RAM, an event loop using `epoll`/`kqueue` multiplexes tens of thousands of connections, data structures are tightly optimized in C, and there is **zero lock contention or thread context-switching** during command execution.
- **Redis 6+ I/O threading**: modern Redis offloads socket reads, parsing, and response writes to worker I/O threads when network bandwidth saturates, while keeping core command execution single-threaded to preserve simple per-command atomicity.
- **Commands that stall the entire server**: `KEYS *` (use incremental `SCAN` instead), `SMEMBERS`/`HGETALL`/`LRANGE 0 -1` on huge collections, synchronous `FLUSHALL`/`FLUSHDB` (add `ASYNC`), `DEL` on massive keys (use **`UNLINK`** for background lazy freeing), and long-running Lua scripts.
- **Operational hygiene**: monitor `SLOWLOG` for commands exceeding a few milliseconds, periodically audit with `redis-cli --bigkeys`, and isolate latency-critical caches from heavy queue or analytics workloads.

#### fu-2
**VI:** Cơ chế quản lý bộ nhớ, TTL expiration và chính sách eviction (`maxmemory-policy`) của Redis hoạt động thế nào để tránh lỗi OOM?
**EN:** How do Redis memory management, TTL expiration, and `maxmemory-policy` eviction work to prevent OOM failures?

**Trả lời:**
- **Hai cơ chế xóa key hết hạn TTL**: Redis không đặt timer riêng cho từng key mà kết hợp **Lazy Expiration** (chỉ kiểm tra và xóa khi có client đọc trúng key) và **Active Expiration** (chạy nền định kỳ lấy mẫu ngẫu nhiên các key có TTL để dọn) — vì vậy key hết hạn không bị đọc vẫn có thể tạm chiếm RAM cho tới lượt quét.
- **Chọn `maxmemory-policy` theo mục đích sử dụng**: với cache thuần, chọn **`allkeys-lru`** (hoặc **`allkeys-lfu`** từ Redis 4+ — thường giữ hit-rate tốt hơn khi có traffic quét một lần không lặp lại); nếu vừa có key có TTL vừa có key không muốn bị đuổi, dùng `volatile-lru`/`volatile-lfu`; còn **`noeviction`** (mặc định) sẽ trả lỗi OOM cho mọi lệnh ghi khi đầy RAM.
- **Nguyên tắc tách instance (Workload Isolation)**: KHÔNG trộn dữ liệu không thể mất (session quan trọng, distributed lock, rate-limit state, queue) chung instance với cache có bật `allkeys-*` eviction — nếu cache phình to, Redis có thể evict mất luôn lock key hoặc job queue đang chạy!
- **Lưu ý về Approximate LRU/LFU và fragmentation**: Redis không dùng LRU tuyệt đối mà lấy mẫu ngẫu nhiên (`maxmemory-samples`, mặc định 5) để tiết kiệm RAM; đồng thời luôn chừa headroom (chỉ đặt `maxmemory` khoảng 60–75% RAM máy) để dự phòng memory fragmentation và bộ nhớ Copy-on-Write khi `fork()`.

**Answer (EN):**
- **Lazy + Active TTL expiration**: Redis avoids per-key timers by combining **lazy expiration** (deleting expired keys on access) with **active expiration** (periodically sampling random keys with TTLs in the background)—so unread expired keys can linger briefly in RAM.
- **Picking the right `maxmemory-policy`**: for pure caches, use **`allkeys-lru`** or **`allkeys-lfu`** (LFU often resists one-off scan pollution better); use `volatile-lru`/`volatile-lfu` if only expiring keys may be evicted; the default **`noeviction`** rejects writes with OOM errors once memory fills.
- **Isolate cache from stateful data**: never mix eviction-enabled cache keys with critical stateful data (distributed locks, queues, sessions) on the same Redis instance—memory pressure under `allkeys-*` can silently evict active locks or pending jobs.
- **Memory headroom**: Redis approximates LRU/LFU by sampling (`maxmemory-samples`) to save memory overhead, and you should cap `maxmemory` around 60–75% of host RAM to absorb allocator fragmentation and `fork()` Copy-on-Write spikes.

#### fu-3
**VI:** Chọn RDB, AOF hay chế độ kết hợp trong Redis như thế nào, và tại sao `BGSAVE` / AOF Rewrite có thể gây tăng đột biến RAM và latency?
**EN:** How do you choose between RDB, AOF, and hybrid persistence in Redis, and why can `BGSAVE` or AOF rewrites trigger memory and latency spikes?

**Trả lời:**
- **So sánh nhanh RDB vs AOF vs Hybrid**: **RDB** tạo snapshot nén gọn (khôi phục restart cực nhanh, nhưng có thể mất vài phút dữ liệu gần nhất kể từ snapshot cuối); **AOF** ghi từng lệnh write tuần tự với `appendfsync everysec` (tối đa mất ~1 giây dữ liệu, nhưng file lớn và replay chậm hơn); từ Redis 4+, **Hybrid (`aof-use-rdb-preamble yes`)** kết hợp phần đầu RDB nén + phần đuôi AOF tăng trưởng, vừa recovery nhanh vừa giữ độ bền cao.
- **Cấu hình `appendfsync`**: `always` (fsync mỗi lệnh — an toàn nhất nhưng bóp nghẹt throughput xuống vài nghìn ops/s), **`everysec`** (mặc định tối ưu nhất cho hầu hết hệ thống, fsync ở luồng nền mỗi giây), `no` (phó mặc cho OS — nhanh nhất nhưng dễ mất nhiều dữ liệu khi mất điện).
- **Cơ chế `fork()` và bẫy Copy-on-Write (CoW)**: khi chạy `BGSAVE` hoặc `BGREWRITEAOF`, Redis gọi syscall `fork()` tạo tiến trình con chia sẻ chung page RAM với tiến trình cha; nếu tiến trình cha đang có lượng ghi cao, Linux phải nhân bản (Copy-on-Write) từng memory page bị sửa — có thể đẩy mức dùng RAM lên **gấp đôi** gây OOM Killer giết Redis, đồng thời chính lời gọi `fork()` trên instance hàng chục GB RAM cũng làm đóng băng event loop vài trăm ms.
- **Best practice production**: tắt **Transparent Huge Pages (THP)** trên Linux (THP làm tăng mạnh chi phí CoW và độ trễ `fork()`), chừa đủ RAM trống (hoặc chạy persistence trên replica thay vì primary nếu chấp nhận đánh đổi failover), và tránh để nhiều instance Redis trên cùng 1 host chạy `BGSAVE` cùng lúc.

**Answer (EN):**
- **RDB vs. AOF vs. Hybrid**: **RDB** produces compact point-in-time snapshots (fast restarts, but risks losing minutes of writes since the last snapshot); **AOF** logs every write command (`appendfsync everysec` limits loss to ~1 second, with slower replay); Redis 4+'s **hybrid mode (`aof-use-rdb-preamble yes`)** combines an RDB prefix with an AOF tail for both fast restarts and strong durability.
- **Tuning `appendfsync`**: `always` fsyncs every write (safest, severe throughput penalty), **`everysec`** is the practical production sweet spot (background fsync once per second), and `no` defers flushing to the OS kernel (fastest, highest data-loss window).
- **The `fork()` and Copy-on-Write (CoW) hazard**: `BGSAVE` and `BGREWRITEAOF` invoke OS `fork()` so a child process writes snapshots while sharing memory pages with the parent; under heavy writes, Linux duplicates every modified page via CoW—potentially **doubling RAM usage** into an OOM kill—and the `fork()` syscall itself can stall the single-threaded event loop for hundreds of milliseconds on large instances.
- **Production mitigations**: disable Linux **Transparent Huge Pages (THP)** (which dramatically worsen CoW amplification and `fork()` latency), reserve generous RAM headroom, stagger snapshot schedules across co-located instances, or offload persistence to replicas when acceptable.

---

### db-009
<!-- meta: level=senior; tags=database,sharding,scalability -->
**VI:** So sánh Sharding và Replication trong database. Chúng giải quyết vấn đề gì khác nhau?
**EN:** Compare database sharding and replication — what different problems do they solve?

**Trả lời chi tiết:**
- **Replication**: tạo **nhiều bản sao giống nhau** của toàn bộ (hoặc 1 phần) dữ liệu trên nhiều node (thường mô hình **Primary-Replica**: 1 node primary nhận write, nhân bản thay đổi sang các replica — replica chỉ phục vụ read). Giải quyết vấn đề: **tăng khả năng đọc** (scale read bằng cách phân tải đọc ra nhiều replica) và **high availability** (nếu primary chết, 1 replica có thể promote lên làm primary mới — failover). **Không giải quyết** được vấn đề 1 node không đủ chứa/xử lý toàn bộ dữ liệu — vì mỗi node (bao gồm mọi replica) vẫn giữ **toàn bộ** dữ liệu giống nhau.
- **Sharding (Partitioning)**: **chia dữ liệu** thành nhiều phần (shard) riêng biệt, mỗi shard nằm trên 1 node khác nhau, mỗi node chỉ giữ **1 phần** dữ liệu tổng (không phải bản sao toàn bộ). Giải quyết vấn đề: dữ liệu **quá lớn để 1 node chứa/xử lý nổi** (scale cả lưu trữ và throughput ghi, vì mỗi shard nhận ghi độc lập, không bottleneck ở 1 node duy nhất như replication).
- **Chiến lược chọn shard key quan trọng** quyết định chất lượng sharding:
  - **Range-based**: chia theo khoảng giá trị (ví dụ `user_id` 1-1000000 → shard 1, tiếp theo → shard 2) — dễ implement, dễ range query trong 1 shard, nhưng dễ bị **hotspot** (nếu dữ liệu mới luôn có ID tăng dần, toàn bộ traffic mới đổ dồn vào 1 shard cuối cùng).
  - **Hash-based**: hash shard key rồi mod theo số shard — phân bố đều traffic hơn, tránh hotspot, nhưng **mất khả năng range query hiệu quả** (dữ liệu liền kề về giá trị bị rải ngẫu nhiên khắp các shard) và **khó thêm/bớt shard** (đổi số shard làm thay đổi hầu hết mapping — cần kỹ thuật **consistent hashing** để giảm thiểu lượng dữ liệu phải di chuyển lại khi resize cluster).
  - **Geo-based**: chia theo vùng địa lý — tối ưu latency (dữ liệu gần user), nhưng dễ bị lệch tải nếu traffic phân bố không đều giữa các vùng.
- **Vấn đề khó của sharding**: **query/JOIN xuyên shard** trở nên phức tạp và chậm hơn nhiều (phải gọi tới nhiều shard rồi tự gộp kết quả ở application layer — mất khả năng JOIN hiệu quả ở tầng DB như 1 node đơn); **transaction xuyên shard** cũng khó như transaction xuyên service (tương tự vấn đề trong microservices — mục 3.11); và **resharding** (thêm shard mới khi hệ thống lớn dần) là 1 trong những vận hành phức tạp và rủi ro nhất của hệ thống dữ liệu lớn.
- **Thực tế thường kết hợp cả 2**: mỗi shard thường **tự có replication riêng** (mỗi shard là 1 cụm Primary-Replica độc lập) — sharding để scale write/storage, replication trong từng shard để đảm bảo availability/scale read của chính shard đó.

**Detailed answer (EN):**
- **Replication**: creates **multiple identical copies** of all (or part of) the dataset across multiple nodes (typically in a **Primary-Replica** setup: the primary accepts writes and replicates changes to replicas, which serve reads). Solves **read scalability** (distributing read load across replicas) and **high availability** (if the primary goes down, a replica can be promoted to primary via failover). It **does not solve** the limit where one node cannot store or handle the entire dataset—every replica still stores the **complete** dataset and writes still bottleneck on a single primary.
- **Sharding (Partitioning)**: **splits the dataset** into distinct slices (shards) across different nodes, so each node holds only **a portion** of the total data rather than a full copy. Solves the ceiling where data is **too large for a single node to store or process**—scaling both storage capacity and write throughput horizontally because each shard accepts writes independently.
- **Shard key strategy** largely determines how well sharding performs:
  - **Range-based**: partitions by key ranges (e.g., `user_id` 1–1,000,000 → shard 1, next range → shard 2)—simple to implement and keeps range queries efficient within a single shard, but prone to **hotspots** (if new records have monotonically increasing IDs, all new write traffic concentrates on the latest shard).
  - **Hash-based**: hashes the shard key and takes modulo the shard count—distributes traffic evenly and avoids hotspots, but **sacrifices efficient range queries** (adjacent values are scattered randomly across shards) and makes **adding/removing shards difficult** (changing the shard count remaps nearly every key—requiring **consistent hashing** to minimize data movement when resizing the cluster).
  - **Geo-based**: partitions by geographic region—optimizes latency by keeping data close to users, though load can become skewed if regional traffic is uneven.
- **Hard challenges of sharding**: **cross-shard queries and JOINs** become far more complex and slower (requiring scatter-gather calls across shards and application-layer merging, losing efficient single-node DB JOINs); **cross-shard transactions** are just as difficult as cross-service transactions (similar to microservices — see section 3.11); and **resharding** (adding shards as data grows) is one of the most complex and risky operations in large-scale data infrastructure.
- **Combining both in practice**: production systems typically combine both patterns—each shard runs its **own replication group** (an independent Primary-Replica cluster per shard). Sharding scales writes and storage, while replication within each shard ensures availability and read scalability for that shard.

**Follow-up:**

#### fu-1
**VI:** Consistent Hashing giải quyết vấn đề gì so với `hash(key) % N` khi resharding, và tại sao thực tế luôn cần Virtual Nodes?
**EN:** What problem does Consistent Hashing solve compared to `hash(key) % N` during resharding, and why are Virtual Nodes essential in practice?

**Trả lời:**
- **Nhược điểm của `hash(key) % N`**: khi số shard `N` tăng hoặc giảm 1 node, kết quả phép chia lấy dư thay đổi trên gần như toàn bộ key (`~(N-1)/N` dữ liệu bị đổi đích), kéo theo lượng di chuyển dữ liệu khổng lồ và gây bão cache miss/IO trên toàn cụm.
- **Cơ chế vòng hash (Hash Ring)**: Consistent Hashing ánh xạ cả các node lẫn key lên cùng một không gian vòng khép kín (`0 .. 2^32 - 1`), mỗi key được gán cho node gần nhất theo chiều kim đồng hồ — khi thêm hoặc bớt 1 node, trung bình chỉ **`1/N`** lượng key thuộc node liền kề bị ảnh hưởng, phần còn lại giữ nguyên.
- **Tại sao vòng hash cơ bản vẫn bị lệch tải**: khi chỉ có vài node vật lý (ví dụ 4–10 node), vị trí hash của các node trên vòng có thể phân bố rất không đều, khiến 1 node gánh 40% traffic; tệ hơn, nếu 1 node chết, toàn bộ tải của nó đổ dồn vào đúng 1 node kế tiếp gây hiệu ứng domino.
- **Vai trò của Virtual Nodes (vnodes)**: mỗi node vật lý được gán hàng trăm điểm đại diện (vnodes) rải đều khắp vòng hash — giúp phân phối dữ liệu đồng đều (độ lệch chuẩn thấp), dễ cấp trọng số khác nhau cho máy cấu hình mạnh/yếu, và khi 1 node chết thì tải của nó được chia đều ra tất cả các node còn lại thay vì đè lên một nạn nhân duy nhất.

**Answer (EN):**
- **Why `hash(key) % N` breaks during scaling**: adding or removing a single node changes the modulus for nearly every key (roughly `(N-1)/N` of the dataset), triggering massive data migration or a cluster-wide cache miss storm.
- **Hash ring mechanics**: Consistent Hashing maps both nodes and keys onto a circular hash space (`0 .. 2^32 - 1`), assigning each key to the first node clockwise; adding or removing a node only moves roughly **`1/N`** of keys belonging to its immediate neighbor.
- **Why a naive ring still skews load**: with a small number of physical servers, hash positions cluster unevenly (one node might own 40% of the ring), and if a node fails, 100% of its traffic slams into a single clockwise neighbor, risking cascading failure.
- **Virtual Nodes (vnodes) fix both issues**: placing hundreds of virtual tokens per physical server across the ring evens out key distribution, supports heterogeneous hardware weights, and spreads a failed node's traffic smoothly across all remaining healthy nodes.

#### fu-2
**VI:** Replication Lag trong kiến trúc Primary-Replica gây ra những lỗi gì cho người dùng, và bạn xử lý thế nào ở production?
**EN:** What user-facing bugs does Replication Lag cause in a Primary-Replica architecture, and how do you mitigate them in production?

**Trả lời:**
- **Read-your-own-writes bị phá vỡ**: với asynchronous replication (mặc định của hầu hết DB để giữ latency ghi thấp), user vừa cập nhật profile hoặc tạo đơn hàng trên Primary xong, request `GET` kế tiếp rơi vào Read Replica bị lag 500ms → user thấy thay đổi của chính mình "biến mất" hoặc nhận lỗi 404.
- **Monotonic reads bị vi phạm & rủi ro mất dữ liệu khi failover**: nếu user load trang 2 lần liên tiếp rơi vào Replica A (lag 50ms) rồi Replica B (lag 2 giây), dữ liệu bị "quay ngược thời gian"; ngoài ra nếu Primary chết đột ngột trước khi đẩy hết WAL sang replica, các commit mới nhất có thể bị mất (RPO > 0).
- **Đánh đổi Sync vs Semi-Sync vs Async Replication**: Synchronous replication chờ replica ghi WAL xong mới ACK (không mất dữ liệu nhưng tăng latency ghi và giảm availability nếu replica chậm); Semi-Sync (như MySQL semi-sync hoặc PostgreSQL `synchronous_standby_names` với 1 trong N standby) cân bằng độ bền và độ sẵn sàng tốt hơn.
- **Các kỹ thuật xử lý thực tế ở tầng app/proxy**: định tuyến các đọc nhạy cảm (sau khi vừa ghi, luồng thanh toán/auth) về **Primary**; gắn token/LSN (hoặc cookie timestamp `last_write_at`) trong 2–5 giây sau ghi để ép đọc từ Primary hoặc chỉ chọn replica có `replay_lsn >= write_lsn`; và đặt health check tự động rút replica ra khỏi read pool khi lag vượt ngưỡng SLA.

**Answer (EN):**
- **Broken read-your-own-writes**: under asynchronous replication (the default for low write latency), a user updates their profile or creates an order on the Primary and immediately hits a Read Replica lagging by 500ms—making their own update appear lost or returning a 404.
- **Non-monotonic reads and failover data loss**: consecutive reads routed to Replica A (50ms lag) and then Replica B (2s lag) make state appear to jump backward in time; additionally, an abrupt Primary crash before WAL ships to replicas can lose recently acknowledged commits (`RPO > 0`).
- **Sync vs. Semi-Sync vs. Async trade-offs**: full synchronous replication guarantees zero data loss at the cost of higher write latency and availability sensitivity; semi-synchronous setups (requiring at least 1 of `N` standbys to confirm WAL receipt) strike a practical middle ground.
- **Application and proxy mitigations**: route consistency-sensitive reads (post-write flows, auth, checkout) to the Primary; track a short post-write stickiness window or commit LSN/GTID so reads wait for or select an up-to-date replica; and automatically eject lagging replicas from the read load balancer when lag exceeds SLA thresholds.

#### fu-3
**VI:** Làm sao xử lý bài toán Hot Shard (Celebrity Problem) và phân trang/sắp xếp xuyên nhiều shard (`ORDER BY ... LIMIT/OFFSET`)?
**EN:** How do you handle a Hot Shard (Celebrity Problem) and cross-shard sorting/pagination (`ORDER BY ... LIMIT/OFFSET`)?

**Trả lời:**
- **Nguyên nhân Hot Shard**: dù đã chọn shard key như `tenant_id` hay `user_id`, phân bố thực tế thường lệch mạnh theo quy luật Pareto — một khách hàng enterprise lớn hoặc tài khoản người nổi tiếng tạo ra 30–50% lưu lượng, làm quá tải riêng 1 shard trong khi các shard khác nhàn rỗi.
- **Cách giảm nhiệt Hot Shard**: (1) **tách riêng (dedicated shard/silo)** cho các tenant/VIP siêu lớn (dựa trên lookup routing table thay vì hash cứng), (2) **key salting** (gắn hậu tố `0..K-1` vào shard key như `celebrity_id#3` để rải ghi ra `K` shard, đổi lại lúc đọc phải gộp `K` nhánh), và (3) che chắn read hotspot bằng **cache nhiều tầng**.
- **Tại sao `ORDER BY ... OFFSET` xuyên shard rất tốn kém**: để lấy trang thứ 10 (`OFFSET 200 LIMIT 20`) từ 10 shard, coordinator bắt buộc phải hỏi **mỗi shard lấy 220 dòng** (`OFFSET + LIMIT`), kéo tổng cộng 2,200 dòng về tầng ứng dụng, merge-sort lại rồi vứt 200 dòng đầu — chi phí tăng tuyến tính theo cả số shard lẫn độ sâu trang.
- **Cách giải quyết phân trang xuyên shard**: chuyển sang **Cursor / Keyset Pagination** (`WHERE (created_at, id) < ($cursor_ts, $cursor_id) ORDER BY created_at DESC, id DESC LIMIT 20` trên mỗi shard rồi k-way merge chỉ `20 × số_shard` dòng), hoặc đẩy toàn bộ nhu cầu tìm kiếm/lọc/phân trang toàn cục sang một **search/read index tập trung** (Elasticsearch/ClickHouse) tách khỏi OLTP sharded DB.

**Answer (EN):**
- **How Hot Shards happen**: even with a sensible shard key like `tenant_id` or `user_id`, real-world traffic follows power-law skew—a single enterprise tenant or celebrity account can drive 30–50% of load onto one shard while peers sit idle.
- **Mitigating Hot Shards**: isolate whale tenants onto **dedicated shards** via a directory/lookup routing table, apply **key salting** (e.g., appending a suffix `0..K-1` to spread writes across `K` shards at the cost of reading `K` buckets), and absorb read hotspots with aggressive multi-tier caching.
- **Why cross-shard `OFFSET` pagination explodes**: serving `OFFSET 200 LIMIT 20` across 10 shards forces every shard to return `220` rows (`OFFSET + LIMIT`), transferring 2,200 rows to the aggregator just to merge-sort and discard 200—scaling poorly with both shard count and page depth.
- **Better cross-shard pagination**: use **keyset/cursor pagination** (each shard fetches only `LIMIT 20` rows past the cursor `(created_at, id)` for a lightweight k-way merge), or offload global search, sorting, and deep pagination to a dedicated read/search store (Elasticsearch, ClickHouse) synced via CDC.

---

### db-010
<!-- meta: level=senior; tags=database,concurrency,locking -->
**VI:** So sánh Optimistic Locking và Pessimistic Locking. Cho ví dụ code minh họa Optimistic Locking.
**EN:** Compare optimistic and pessimistic locking, with a code example for optimistic locking.

**Trả lời chi tiết:**
- **Pessimistic Locking**: giả định **xung đột sẽ xảy ra**, nên **lock dữ liệu ngay khi đọc** (trước khi sửa) để chặn transaction khác không được đọc/sửa cùng dữ liệu đó cho tới khi transaction hiện tại hoàn tất (`SELECT ... FOR UPDATE` trong SQL). An toàn tuyệt đối chống race condition, nhưng **giảm concurrency** (transaction khác phải chờ), và nếu giữ lock quá lâu hoặc có bug không release đúng, dễ dẫn tới **deadlock** hoặc throughput giảm mạnh dưới tải cao.
- **Optimistic Locking**: giả định **xung đột hiếm xảy ra**, nên **không lock** khi đọc — chỉ **kiểm tra lại** tại thời điểm ghi xem dữ liệu có bị ai khác sửa trong lúc mình đang xử lý không (thường qua 1 cột `version` tăng dần hoặc `updated_at` timestamp). Nếu phát hiện xung đột (version không khớp), **reject update và yêu cầu retry** (đọc lại data mới, xử lý lại logic, thử update lại) thay vì chặn trước.
  ```sql
  -- Đọc kèm version hiện tại
  SELECT id, balance, version FROM accounts WHERE id = 1; -- version = 5

  -- Update kèm điều kiện check version chưa đổi
  UPDATE accounts
  SET balance = balance - 100, version = version + 1
  WHERE id = 1 AND version = 5;
  -- Nếu 0 row bị ảnh hưởng (affected rows = 0) → đã có transaction khác update trước,
  -- version hiện tại không còn là 5 → phải đọc lại và retry toàn bộ logic.
  ```
- **Trade-off chọn loại nào**: Optimistic phù hợp khi **xung đột thực tế hiếm** (nhiều user đọc, ít khi 2 người cùng sửa đúng 1 record cùng lúc) — tận dụng được throughput cao hơn vì không tốn chi phí lock khi phần lớn trường hợp không xung đột. Pessimistic phù hợp khi **xung đột thường xuyên** hoặc **hậu quả xung đột quá nghiêm trọng** nếu để retry (ví dụ hệ thống đặt vé/suất giới hạn số lượng cực thấp, nhiều request cùng tranh nhau 1 record cụ thể tại 1 thời điểm — retry liên tục dưới tải cao có thể gây "thundering herd" làm tình hình tệ hơn là chặn trước bằng lock).
- **Lưu ý khi dùng Optimistic Locking trong thực tế**: cần có **chiến lược retry rõ ràng** ở application code (giới hạn số lần retry, có thể kèm backoff ngắn), và UX cần xử lý hợp lý trường hợp retry thất bại nhiều lần liên tiếp (báo lỗi rõ cho user thay vì loop vô hạn).

**Detailed answer (EN):**
- **Pessimistic Locking**: assumes **conflicts will occur**, so it **locks the data immediately on read** (before modifying) to block other transactions from reading/updating the same rows until the current transaction completes (`SELECT ... FOR UPDATE` in SQL). Strictly prevents race conditions, but **reduces concurrency** (other transactions must wait); holding locks too long or failing to release them cleanly can easily trigger **deadlocks** or severe throughput drops under high load.
- **Optimistic Locking**: assumes **conflicts are rare**, so it acquires **no lock** when reading—instead, at write time it **verifies** whether anyone else modified the row in the interim (typically via an incrementing `version` column or an `updated_at` timestamp). If a conflict is detected (version mismatch), the database **rejects the update and the caller retries** (re-reading fresh data, re-running business logic, and retrying the update) rather than blocking upfront:
  ```sql
  -- Read the row along with its current version
  SELECT id, balance, version FROM accounts WHERE id = 1; -- version = 5

  -- Update conditionally only if the version has not changed
  UPDATE accounts
  SET balance = balance - 100, version = version + 1
  WHERE id = 1 AND version = 5;
  -- If 0 rows are affected (affected rows = 0), another transaction updated it first
  -- and the current version is no longer 5 -> re-read and retry the entire logic.
  ```
- **Trade-offs for choosing**: Optimistic locking works best when **contention is genuinely rare** (many readers, infrequent concurrent edits to the same record)—delivering higher throughput by skipping lock overhead in the uncontended common case. Pessimistic locking fits when **contention is frequent** or **retries are too costly** (e.g., flash-sale ticketing with very limited seats where many requests hammer the exact same record simultaneously—constant optimistic retries under high contention can cause a "thundering herd" that performs worse than serializing access with locks).
- **Practical considerations for Optimistic Locking**: implement an **explicit retry strategy** in application code (capped retry attempts, optionally with brief backoff), and design the UX to handle repeated retry failures cleanly (surfacing a clear error to the user rather than looping indefinitely).

**Follow-up:**

#### fu-1
**VI:** Deadlock trong Pessimistic Locking xảy ra khi nào (kể cả những nguyên nhân ít ngờ tới), và cách phòng tránh hiệu quả nhất là gì?
**EN:** When do deadlocks occur under Pessimistic Locking (including non-obvious causes), and what are the most effective prevention strategies?

**Trả lời:**
- **Chu trình khóa chéo kinh điển**: Transaction A giữ lock row `1` và chờ lock row `2`, đồng thời Transaction B giữ lock row `2` và chờ lock row `1`; DB phát hiện chu trình qua wait-for graph (PostgreSQL kiểm tra sau `deadlock_timeout`, mặc định 1 giây) và tự động **abort một victim** (`SQLSTATE 40P01`).
- **Các nguyên nhân deadlock ít ngờ tới ở production**: cập nhật 2 dòng theo thứ tự ngẫu nhiên từ mảng ID chưa sort, khóa **foreign key** trên bảng cha (`FOR KEY SHARE` trong Postgres) xung đột với `UPDATE` bảng cha, cập nhật **secondary index** làm khóa chéo với PK, và **gap lock** trong MySQL InnoDB ở mức Repeatable Read.
- **Cách phòng tránh hàng đầu — Lock Ordering cố định**: trước khi chạy `SELECT ... FOR UPDATE` hoặc `UPDATE` nhiều dòng (ví dụ chuyển tiền giữa 2 ví, trừ tồn kho nhiều SKU trong 1 giỏ hàng), luôn **sort tập ID tăng dần** (`ORDER BY id ASC`) để mọi transaction xin lock theo đúng một chiều duy nhất, triệt tiêu hoàn toàn chu trình chờ.
- **Bảo vệ hệ thống khi lock tranh chấp cao**: giữ transaction cực ngắn (TUYỆT ĐỐI không gọi HTTP API bên ngoài trong lúc đang giữ DB lock!), đặt **`lock_timeout`** (ví dụ 2–5 giây) để fail fast thay vì treo cạn connection pool, và bọc logic retry ngắn cho lỗi deadlock `40P01` ở tầng app.

**Answer (EN):**
- **Classic circular wait**: Transaction A locks row `1` and requests row `2` while Transaction B holds row `2` and requests row `1`; the engine's deadlock detector checks the wait-for graph (after `deadlock_timeout`, 1s by default in Postgres) and **aborts one victim** (`SQLSTATE 40P01`).
- **Subtle real-world triggers**: bulk updates iterating over unsorted ID lists, **foreign-key checks** acquiring shared locks on parent rows while another transaction updates the parent, concurrent secondary-index updates, and **InnoDB gap locks** colliding with concurrent inserts under Repeatable Read.
- **Primary prevention — canonical lock ordering**: whenever locking multiple rows (e.g., transferring between two accounts or reserving multiple SKUs in an order), always **sort target IDs consistently** (`ORDER BY id ASC`) so every transaction acquires locks in the exact same order, making cycles impossible.
- **Production guardrails**: keep transactions short (never make outbound HTTP calls while holding DB locks), configure **`lock_timeout`** (e.g., 2–5s) to fail fast instead of exhausting the connection pool, and add bounded retries on deadlock error codes.

#### fu-2
**VI:** `SELECT ... FOR UPDATE SKIP LOCKED` và `NOWAIT` khác `FOR UPDATE` thường thế nào, và dùng `SKIP LOCKED` để làm job queue trong DB ra sao?
**EN:** How do `SELECT ... FOR UPDATE SKIP LOCKED` and `NOWAIT` differ from plain `FOR UPDATE`, and how does `SKIP LOCKED` power DB-backed job queues?

**Trả lời:**
- **`NOWAIT` (fail fast)**: thay vì treo chờ khi gặp row đang bị transaction khác khóa, `SELECT ... FOR UPDATE NOWAIT` lập tức ném lỗi (`lock_not_available`) — hữu ích khi cần báo ngay cho user "tài nguyên đang có người chỉnh sửa" hoặc chuyển sang nhánh fallback thay vì chiếm giữ connection.
- **`SKIP LOCKED` (bỏ qua row đang bị khóa)**: DB âm thầm bỏ qua mọi row đã có lock và lấy ngay các row kế tiếp còn rảnh, ví dụ `SELECT id FROM jobs WHERE status = 'pending' ORDER BY run_at LIMIT 10 FOR UPDATE SKIP LOCKED` — cho phép hàng chục worker cùng kéo việc song song mà **không bao giờ block nhau** và không xử lý trùng job.
- **Hiệu quả của DB-backed queue với `SKIP LOCKED`**: với quy mô vừa (vài trăm đến vài nghìn job/giây), dùng PostgreSQL + `SKIP LOCKED` (như River, Graphile Worker, Oban) giúp tái sử dụng ngay ACID transaction (tạo đơn hàng và enqueue job trong đúng 1 commit — không cần Transactional Outbox riêng) và bớt phải vận hành thêm RabbitMQ/Redis.
- **Lưu ý vận hành khi dùng DB làm queue**: phải có **partial index** trên `(run_at) WHERE status = 'pending'` để worker không quét hàng triệu job cũ, cấu hình `autovacuum` tích cực (vì queue update/delete liên tục sinh rất nhiều dead tuples), và giữ cơ chế `locked_at` / heartbeat timeout để thu hồi job nếu worker bị crash đột ngột.

**Answer (EN):**
- **`NOWAIT` for fail-fast contention**: instead of blocking when a target row is already locked, `SELECT ... FOR UPDATE NOWAIT` immediately raises a `lock_not_available` error—ideal when you want to tell the user a record is currently being edited or trigger an instant fallback rather than tying up a connection.
- **`SKIP LOCKED` for non-blocking work claiming**: the database skips any currently locked rows and immediately locks the next available ones—e.g., `SELECT id FROM jobs WHERE status = 'pending' ORDER BY run_at LIMIT 10 FOR UPDATE SKIP LOCKED`—letting many concurrent workers claim distinct jobs with **zero lock waiting**.
- **Why DB-backed queues shine at moderate scale**: up to hundreds or a few thousand jobs/sec, PostgreSQL + `SKIP LOCKED` (used by Oban, River, Graphile Worker) gives transactional enqueuing in the same commit as business writes without deploying a separate broker.
- **Operational caveats**: create a **partial index** on `(run_at) WHERE status = 'pending'`, tune `autovacuum` aggressively to counter heavy tuple churn, and track visibility timeouts/heartbeats so crashed workers do not leave jobs stranded.

#### fu-3
**VI:** Khi row cần khóa chưa tồn tại hoặc thao tác nằm ngoài DB (gọi API bên thứ ba), bạn dùng PostgreSQL Advisory Lock hay Redis Distributed Lock — và Fencing Token có vai trò gì?
**EN:** When there is no existing row to lock or the critical section calls an external API, how do PostgreSQL Advisory Locks compare to Redis Distributed Locks—and why do Fencing Tokens matter?

**Trả lời:**
- **PostgreSQL Advisory Lock (`pg_advisory_xact_lock`)**: khóa logic theo 1 cặp khóa số nguyên tùy ý (ví dụ hash của `user_id + action`) mà không cần có row thật trong bảng; dùng biến thể `*_xact_lock` sẽ **tự động nhả lock khi transaction commit/rollback** (tránh quên unlock), cực kỳ tiện cho chống chạy trùng cron job hoặc chống tạo trùng resource khi cùng dùng 1 DB.
- **Redis Distributed Lock (`SET key token NX PX ttl`)**: phù hợp khi tài nguyên trải nhiều service không dùng chung 1 DB; cần gán **unique random token** cho mỗi holder và nhả khóa bằng **Lua script kiểm tra đúng token rồi mới `DEL`** để tránh Worker A hết TTL lại vô tình xóa nhầm khóa mà Worker B vừa lấy.
- **Điểm yếu chí mạng của lock dựa trên TTL (GC pause / network stall)**: Worker A lấy được khóa Redis với TTL 10 giây, nhưng bị GC pause hoặc lag mạng 12 giây → khóa hết hạn, Worker B lấy được khóa và ghi vào DB/storage, sau đó A tỉnh dậy và vẫn tưởng mình đang giữ khóa rồi **ghi đè dữ liệu của B**!
- **Fencing Token để đảm bảo tính đúng đắn tuyệt đối**: hệ thống cấp khóa trả về một **số thứ tự tăng đơn điệu (fencing token)** mỗi lần cấp lock (ví dụ token `33` cho A, `34` cho B); tầng lưu trữ đích (DB) kiểm tra và **từ chối mọi yêu cầu ghi mang token nhỏ hơn token lớn nhất đã thấy** (`WHERE fencing_token < $token`) — đây là lý do cho các hệ thống đòi hỏi an toàn tuyệt đối (không chỉ tối ưu hiệu năng), người ta kết hợp DB constraint/version hoặc consensus store (etcd/ZooKeeper) thay vì chỉ tin Redis lock thuần.

**Answer (EN):**
- **PostgreSQL Advisory Locks (`pg_advisory_xact_lock`)**: acquire application-defined locks keyed by arbitrary integers (e.g., hashed `user_id + action`) without needing an underlying table row; the transaction-scoped `*_xact_lock` variant **automatically releases on commit or rollback**, making it clean for single-DB coordination and cron deduplication.
- **Redis Distributed Locks (`SET key token NX PX ttl`)**: useful across services that do not share a database; always store a **unique caller token** and release via an atomic **Lua compare-and-delete script** so a stalled worker whose TTL expired cannot accidentally delete another worker's active lock.
- **Why TTL-based locks alone are unsafe under stalls**: if Worker A acquires a 10-second lock, hits a 12-second GC pause, and wakes up after Worker B has legitimately acquired the lock, A still believes it owns the lock and can corrupt shared state.
- **Fencing Tokens close the safety gap**: the lock service issues a **monotonically increasing token** on each acquisition (A gets `33`, B gets `34`), and the downstream storage rejects any write carrying a token older than the highest seen (`WHERE fencing_token < $token`). Without fencing (or DB-level unique/version constraints), Redis locks should only be relied on for efficiency (avoiding duplicate work), not strict correctness.

---

### db-011
<!-- meta: level=senior; tags=sql,joins -->
**VI:** Giải thích các loại SQL JOIN (INNER, LEFT, RIGHT, FULL OUTER) với ví dụ cụ thể.
**EN:** Explain SQL JOIN types with concrete examples.

**Trả lời chi tiết:**
- **INNER JOIN**: chỉ trả về row có **match ở cả 2 bảng** — row không có match ở bảng còn lại bị loại bỏ hoàn toàn. Ví dụ: `SELECT * FROM orders INNER JOIN customers ON orders.customer_id = customers.id` chỉ trả order **có** customer tương ứng tồn tại, order với `customer_id` không khớp bất kỳ customer nào sẽ bị bỏ qua.
- **LEFT (OUTER) JOIN**: trả về **toàn bộ row của bảng bên trái**, kèm dữ liệu match từ bảng phải nếu có — nếu không có match, các cột của bảng phải sẽ là `NULL`. Dùng phổ biến khi cần giữ đủ danh sách từ 1 bảng chính dù có thể thiếu dữ liệu liên quan (ví dụ: "liệt kê tất cả customer, kèm tổng số order nếu có — kể cả customer chưa từng đặt order nào" → `LEFT JOIN orders` từ `customers`, customer chưa order sẽ có order-related columns là NULL).
- **RIGHT (OUTER) JOIN**: ngược lại LEFT JOIN — giữ toàn bộ row bảng bên phải, match với bảng trái nếu có. Về bản chất **tương đương đổi chỗ 2 bảng và dùng LEFT JOIN** — nhiều team coding convention chỉ dùng LEFT JOIN cho nhất quán, hiếm dùng RIGHT JOIN trong thực tế dù chức năng tương đương.
- **FULL OUTER JOIN**: trả về **toàn bộ row của cả 2 bảng**, match được thì ghép, không match thì phần thiếu là `NULL` ở bên tương ứng — gộp toàn bộ dữ liệu từ 2 bảng dù có khớp hay không. Ít dùng hơn 3 loại trên, phù hợp khi cần đối chiếu/so sánh đầy đủ dữ liệu từ 2 nguồn (ví dụ tìm chênh lệch giữa 2 bảng để audit). Lưu ý: **MySQL không hỗ trợ `FULL OUTER JOIN` trực tiếp** (phải giả lập bằng `UNION` của LEFT JOIN và RIGHT JOIN), khác với PostgreSQL/SQL Server hỗ trợ native.
- **CROSS JOIN**: trả về **tích Descartes** — mọi row bảng trái kết hợp với mọi row bảng phải (không cần điều kiện match) — kết quả có `M × N` row. Hiếm dùng trực tiếp trong business logic thông thường (dễ tạo ra lượng dữ liệu khổng lồ ngoài ý muốn nếu viết nhầm thiếu điều kiện `ON`/`WHERE`), nhưng hữu ích khi thực sự cần tạo mọi tổ hợp có thể (ví dụ tạo lịch mọi cặp ngày × mọi phòng trống để kiểm tra khả dụng).
- **Hiệu năng JOIN phụ thuộc index**: JOIN hiệu quả cần **index đúng trên cột dùng để JOIN** ở cả 2 bảng (đặc biệt cột phía "nhiều" trong quan hệ 1-nhiều) — thiếu index, DB phải quét toàn bộ bảng (full table scan) để tìm match, cực chậm với bảng lớn; đây là điều đầu tiên cần kiểm tra khi 1 query JOIN chạy chậm bất thường (xem `EXPLAIN` ở mục 4.14).

**Detailed answer (EN):**
- **INNER JOIN**: returns only rows that have a **match in both tables**—rows without a counterpart in the other table are excluded completely. Example: `SELECT * FROM orders INNER JOIN customers ON orders.customer_id = customers.id` returns only orders that **have** a corresponding customer; any order whose `customer_id` matches no customer is omitted.
- **LEFT (OUTER) JOIN**: returns **all rows from the left table**, along with matched columns from the right table when available—if no match exists, right-table columns evaluate to `NULL`. Widely used when you need every row from a primary table even if related records are missing (e.g., "list all customers along with their orders, including customers who have never placed an order" → `LEFT JOIN orders` from `customers`, where customers without orders have `NULL` in order columns).
- **RIGHT (OUTER) JOIN**: the reverse of `LEFT JOIN`—retains all rows from the right table and matches rows from the left when available. Fundamentally **equivalent to swapping the two tables and using `LEFT JOIN`**—many engineering teams standardize on `LEFT JOIN` only for readability and consistency, rarely using `RIGHT JOIN` in practice despite identical semantics.
- **FULL OUTER JOIN**: returns **all rows from both tables**, pairing matched rows and filling missing sides with `NULL`—merging complete datasets from both tables regardless of whether they match. Less common than the three above, but useful for full reconciliation or auditing differences between two data sources. Note: **MySQL does not support `FULL OUTER JOIN` natively** (it must be emulated via `UNION` of a `LEFT JOIN` and a `RIGHT JOIN`), unlike PostgreSQL and SQL Server which provide native support.
- **CROSS JOIN**: returns the **Cartesian product**—every row from the left table paired with every row from the right table (no join predicate), producing `M × N` rows. Rarely used directly in everyday business queries (easily generates massive unintended datasets if an `ON`/`WHERE` clause is omitted by mistake), yet handy when every combination is genuinely required (e.g., generating all date × room pairs to evaluate availability).
- **JOIN performance relies on indexing**: fast JOINs require **proper indexes on the join columns** across both tables (especially the foreign-key column on the "many" side of a 1-to-many relationship). Without an index, the database falls back to full table scans to locate matches, becoming severely slow on large tables—this is the very first thing to inspect via `EXPLAIN` whenever a JOIN query runs unexpectedly slow (see section 4.14).

**Follow-up:**

#### fu-1
**VI:** Để tìm các customer **chưa từng** đặt order nào (anti-join), so sánh `LEFT JOIN ... IS NULL`, `NOT EXISTS`, và `NOT IN` — tại sao `NOT IN` có bẫy `NULL` cực nguy hiểm?
**EN:** To find customers who have **never** placed an order (an anti-join), compare `LEFT JOIN ... IS NULL`, `NOT EXISTS`, and `NOT IN`—and explain the `NOT IN` `NULL` trap.

**Trả lời:**
- **3 cách viết phổ biến**: (1) `LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL`, (2) `WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)`, và (3) `WHERE c.id NOT IN (SELECT customer_id FROM orders)`.
- **Cạm bẫy chết người của `NOT IN` với `NULL`**: trong logic 3 giá trị của SQL (`TRUE`/`FALSE`/`UNKNOWN`), `c.id NOT IN (1, 2, NULL)` tương đương `c.id <> 1 AND c.id <> 2 AND c.id <> NULL` — vì mọi phép so sánh với `NULL` đều ra `UNKNOWN`, toàn bộ biểu thức không bao giờ là `TRUE` → **chỉ cần 1 dòng duy nhất trong `orders` có `customer_id IS NULL`, câu query `NOT IN` sẽ âm thầm trả về 0 dòng!**
- **Tại sao Senior thường ưu tiên `NOT EXISTS`**: `NOT EXISTS` an toàn tuyệt đối trước `NULL`, biểu đạt ý định anti-join rõ ràng nhất, và cho phép query planner áp dụng **Hash Anti Join / Merge Anti Join** hoặc **short-circuit** (dừng tìm ngay khi thấy 1 order đầu tiên của customer đó thay vì quét hết toàn bộ order của họ).
- **Lưu ý khi dùng `LEFT JOIN ... IS NULL`**: trong `WHERE o.id IS NULL`, phải kiểm tra cột chắc chắn `NOT NULL` của bảng phải (thường là primary key `o.id` hoặc cột join), không kiểm tra một cột nullable ngẫu nhiên vì sẽ nhận nhầm các customer có order nhưng cột đó bị `NULL`.

**Answer (EN):**
- **Three common anti-join patterns**: (1) `LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL`, (2) `WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)`, and (3) `WHERE c.id NOT IN (SELECT customer_id FROM orders)`.
- **The notorious `NOT IN` `NULL` trap**: under SQL three-valued logic, `c.id NOT IN (1, 2, NULL)` evaluates to `c.id <> 1 AND c.id <> 2 AND c.id <> NULL`; because `<> NULL` yields `UNKNOWN`, the predicate never evaluates to `TRUE`—**a single `NULL` `customer_id` in `orders` silently causes the entire query to return zero rows**.
- **Why Senior engineers favor `NOT EXISTS`**: it is completely immune to `NULL` traps, expresses anti-join intent directly, and lets modern optimizers execute a **Hash/Merge Anti Join** or short-circuit on the very first matching order per customer.
- **`LEFT JOIN ... IS NULL` caveat**: always test a guaranteed `NOT NULL` column on the right table (such as its primary key `o.id`), never a nullable attribute that could falsely match existing rows.

#### fu-2
**VI:** Trong `LEFT JOIN`, đặt điều kiện lọc của bảng bên phải vào mệnh đề `ON` khác gì so với đặt trong mệnh đề `WHERE`?
**EN:** In a `LEFT JOIN`, what is the critical difference between filtering the right table in the `ON` clause versus the `WHERE` clause?

**Trả lời:**
- **Thứ tự thực thi logic**: điều kiện trong `ON` được áp dụng **trong lúc ghép bảng** (quyết định row nào của bảng phải được match vào bảng trái — nếu không khớp, row bảng trái vẫn được giữ lại với các cột bảng phải là `NULL`); còn điều kiện trong `WHERE` chạy **sau khi đã JOIN xong** trên toàn bộ tập kết quả tạm.
- **Lỗi kinh điển — vô tình biến `LEFT JOIN` thành `INNER JOIN`**: nếu viết `FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.status = 'paid'`, các customer chưa có order nào sẽ có `o.status IS NULL`, và `NULL = 'paid'` không phải `TRUE` → bị `WHERE` loại bỏ sạch, mất hoàn toàn ý nghĩa `LEFT JOIN`!
- **Cách viết đúng khi muốn giữ đủ bảng trái**: đưa điều kiện lọc bảng phải lên mệnh đề `ON`: `LEFT JOIN orders o ON c.id = o.customer_id AND o.status = 'paid'` → mọi customer đều xuất hiện trong kết quả, chỉ những order có `status = 'paid'` mới được ghép vào, còn customer chưa có đơn đã thanh toán sẽ hiện với cột order là `NULL`.
- **Phân biệt ngoại lệ duy nhất**: điều kiện trên bảng phải trong `WHERE` chỉ có ý nghĩa khi bạn cố tình lọc theo trạng thái `NULL` (ví dụ `WHERE o.id IS NULL` cho anti-join) hoặc lọc trên cột của bảng **bên trái** (`WHERE c.country = 'VN'`).

**Answer (EN):**
- **Logical evaluation order**: predicates in the `ON` clause filter right-table rows **during the join** (unmatched left rows are still preserved with `NULL`s on the right), whereas predicates in the `WHERE` clause filter **after** the join has already produced its combined rows.
- **Classic bug — silently turning a `LEFT JOIN` into an `INNER JOIN`**: writing `FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.status = 'paid'` discards every customer without orders because their `o.status` is `NULL`, and `NULL = 'paid'` evaluates to `UNKNOWN`.
- **How to preserve all left-table rows**: move the right-table filter into `ON`: `LEFT JOIN orders o ON c.id = o.customer_id AND o.status = 'paid'`—every customer stays in the result, joined only to their paid orders (and `NULL` otherwise).
- **When right-table `WHERE` filters are intentional**: filtering right-table columns in `WHERE` only belongs in anti-join checks (`WHERE o.id IS NULL`), while left-table filters (`WHERE c.country = 'VN'`) belong cleanly in `WHERE`.

#### fu-3
**VI:** Query planner của PostgreSQL chọn giữa 3 thuật toán vật lý `Nested Loop`, `Hash Join`, và `Merge Join` dựa trên tiêu chí nào?
**EN:** How does PostgreSQL's query planner choose among the three physical join algorithms—`Nested Loop`, `Hash Join`, and `Merge Join`?

**Trả lời:**
- **Nested Loop Join**: duyệt từng dòng của bảng ngoài (outer) và tra cứu dòng khớp ở bảng trong (inner) — cực nhanh khi tập outer rất nhỏ (ví dụ sau khi lọc còn vài chục row) **và** bảng inner có index trên cột join (`O(M × log N)`), nhưng biến thành thảm họa `O(M × N)` nếu planner ước lượng sai số row (stale stats) khiến outer thực tế có hàng trăm nghìn dòng.
- **Hash Join**: đọc bảng nhỏ hơn để dựng bảng băm (hash table) trong `work_mem`, rồi quét bảng lớn hơn một lượt để probe (`O(M + N)`) — rất mạnh cho join hai bảng lớn theo điều kiện bằng (`=`) khi không có index phù hợp, nhưng nếu hash table vượt `work_mem`, Postgres phải chia nhiều batch tràn ra đĩa (disk spill) làm giảm tốc độ đáng kể.
- **Merge Join**: yêu cầu cả hai đầu vào đã được **sắp xếp theo khóa join** rồi quét song song hai con trỏ như bước merge của Merge Sort (`O(M + N)` nếu đã sẵn thứ tự) — tỏa sáng khi cả hai bảng đều rất lớn (vượt RAM làm Hash Join phải spill) hoặc khi dữ liệu đã sẵn thứ tự từ B-Tree index hay cần sẵn `ORDER BY` trên chính khóa join đó.
- **Ứng dụng khi đọc `EXPLAIN ANALYZE`**: nếu thấy `Nested Loop` với `actual rows` lớn bất ngờ ở nhánh outer → kiểm tra `ANALYZE` statistics hoặc thiếu index ở inner; nếu thấy `Hash Join` có `Batches: 8` (spill disk) → cân nhắc giảm cột/row trước join hoặc tăng `work_mem` theo session cho truy vấn báo cáo nặng.

**Answer (EN):**
- **Nested Loop Join**: iterates over the outer input and probes the inner input per row—blazing fast when the outer set is tiny and the inner join key is indexed (`O(M × log N)`), but catastrophic (`O(M × N)`) if stale statistics trick the planner into running it with a large actual outer set.
- **Hash Join**: builds an in-memory hash table of the smaller relation inside `work_mem`, then streams the larger relation to probe it (`O(M + N)`)—ideal for large unindexed equi-joins (`=`), though exceeding `work_mem` forces multi-batch disk spills that hurt latency.
- **Merge Join**: walks two inputs **already sorted on the join key** in lockstep (`O(M + N)` without extra sorting)—excels on very large datasets that would spill a Hash Join, or when inputs already arrive sorted via B-Tree indexes or feed an `ORDER BY` on the join key.
- **Using this during `EXPLAIN ANALYZE` tuning**: an unexpected `Nested Loop` over many outer rows signals stale stats or a missing inner index; a `Hash Join` showing `Batches > 1` signals disk spill, pointing to tighter pre-join filtering or a higher per-session `work_mem`.

---

### db-012
<!-- meta: level=senior; tags=mongodb,nosql,schema-design -->
**VI:** Trong MongoDB, khi nào nên Embedding (nhúng dữ liệu) và khi nào nên Referencing (tham chiếu)?
**EN:** In MongoDB, when should you embed data vs reference it?

**Trả lời chi tiết:**
- **Embedding**: nhúng dữ liệu liên quan **trực tiếp vào trong document cha** dưới dạng nested object/array — đọc 1 lần (1 query) là lấy đủ toàn bộ dữ liệu cần, không cần "join" riêng. Ví dụ: `post` document chứa trực tiếp mảng `comments` nhúng bên trong.
- **Referencing**: lưu **ID tham chiếu** tới document ở collection khác (giống foreign key SQL), cần query/`$lookup` riêng để lấy dữ liệu liên quan khi cần.
- **Khi nào nên Embedding**:
  - Dữ liệu liên quan **luôn được đọc cùng nhau** với document cha (hầu như không có use case cần đọc riêng dữ liệu con mà không cần document cha) — embedding tiết kiệm hẳn 1 round-trip query.
  - Quan hệ **1-to-few** hoặc dữ liệu con có **giới hạn số lượng hợp lý, không tăng vô hạn** (ví dụ địa chỉ giao hàng của 1 user — hiếm khi 1 user có hàng nghìn địa chỉ) — tránh embedding khi dữ liệu con có thể tăng **không giới hạn** theo thời gian (ví dụ embedding toàn bộ comment của 1 post có thể viral hàng chục nghìn comment — document sẽ phình to vượt giới hạn **16MB/document** của MongoDB, và mọi lần đọc post cũng kéo theo toàn bộ comment dù không cần).
  - Dữ liệu con **không cần được truy vấn/update độc lập** thường xuyên tách biệt khỏi document cha.
- **Khi nào nên Referencing**:
  - Dữ liệu con **được nhiều document khác cùng tham chiếu tới** (ví dụ 1 `author` được tham chiếu bởi hàng nghìn `post` khác nhau) — embedding sẽ nhân bản dữ liệu author ra khắp mọi post, và mỗi lần author đổi thông tin phải update lại toàn bộ các post đó (ngược hoàn toàn nguyên tắc tránh update nhiều nơi).
  - Quan hệ **1-to-many với số lượng lớn/không giới hạn**, hoặc **many-to-many**.
  - Cần **truy vấn/update độc lập** dữ liệu con thường xuyên mà không liên quan tới document cha (ví dụ cần tìm kiếm/filter trực tiếp trên collection `comments` riêng biệt theo nhiều tiêu chí khác nhau, không chỉ qua post cha).
- **Giải pháp trung gian hay dùng trong thực tế — Hybrid**: embedding **1 phần tóm tắt/N bản ghi gần nhất** (ví dụ chỉ nhúng 5 comment mới nhất trực tiếp vào post để hiển thị preview nhanh không cần query riêng) kết hợp **reference tới collection đầy đủ** cho trường hợp cần xem toàn bộ (phân trang riêng) — cân bằng giữa tốc độ đọc phổ biến (preview) và khả năng mở rộng không giới hạn (full list).

**Detailed answer (EN):**
- **Embedding**: stores related data **directly inside the parent document** as nested objects or arrays—a single read (1 query) fetches everything needed with no separate join. Example: a `post` document embedding its `comments` array directly inside.
- **Referencing**: stores **reference IDs** pointing to documents in another collection (analogous to SQL foreign keys), requiring a separate query or `$lookup` when the related data is needed.
- **When to Embed**:
  - Related data is **always read together** with the parent document (there is virtually no use case requiring the child data independently)—embedding eliminates an extra query round-trip.
  - **One-to-few** relationships or child lists with a **reasonable upper bound that will not grow indefinitely** (e.g., a user's shipping addresses—few users have thousands). Avoid embedding child arrays that can grow **unbounded** over time (e.g., all comments on a viral post with tens of thousands of comments), as the document can breach MongoDB's **16MB per-document limit** and every post read will haul all comments even when unneeded.
  - Child data **does not need to be queried or updated independently** outside the parent document.
- **When to Reference**:
  - Child data is **shared/referenced by many parent documents** (e.g., one `author` referenced across thousands of `posts`)—embedding duplicates author fields across every post, forcing widespread updates whenever the author changes their info (violating single-point-of-update maintainability).
  - **One-to-many relationships with large/unbounded cardinality**, or **many-to-many** relationships.
  - You need to **query or update child records independently** of the parent (e.g., searching and filtering directly on a standalone `comments` collection across arbitrary criteria, not just through the parent post).
- **Practical middle ground — Hybrid (Subset Pattern)**: embed a **compact summary or the latest N items** directly in the parent (e.g., embedding only the 5 most recent comments in the post for fast preview rendering without a second query) while maintaining **references to a full collection** for paginated full-list views—balancing common-case read speed with unbounded scalability.

**Follow-up:**

#### fu-1
**VI:** Nếu lỡ chọn embedding cho dữ liệu ngày càng phình to và cần tách sang referencing, làm sao migrate schema MongoDB mà không gây downtime?
**EN:** If you mistakenly embedded data that later grew unbounded and must be moved to a referenced collection, how do you migrate the MongoDB schema with zero downtime?

**Trả lời:**
- **Áp dụng Expand-and-Contract cùng `schemaVersion` (tương tự `db-015`)**: thêm trường `schemaVersion` (ví dụ `1` = embedded, `2` = referenced) và tạo collection mới kèm index đầy đủ trước khi đụng tới dữ liệu cũ.
- **Giai đoạn 1 — Dual-Read + Dual-Write / Write-to-New**: deploy app code biết đọc từ cả 2 nguồn (nếu `schemaVersion == 2` đọc từ collection mới, ngược lại fallback đọc mảng embedded cũ), còn mọi write mới sẽ ghi sang collection mới (hoặc dual-write trong thời gian chuyển tiếp để đảm bảo rollback an toàn).
- **Giai đoạn 2 — Background Backfill idempotent theo batch nhỏ**: chạy worker quét các document có `schemaVersion: 1` theo cursor (`_id`), dùng `bulkWrite` với `upsert` (idempotent) chuyển dữ liệu con sang collection mới, rồi cập nhật document cha sang `schemaVersion: 2` (kèm `$unset` mảng cũ sau khi xác nhận) với rate-limit chặt để **không đẩy replication lag của replica set tăng vọt**.
- **Giai đoạn 3 — Dọn dẹp (Contract)**: sau khi xác nhận 0 document còn ở `schemaVersion: 1` và qua cửa sổ theo dõi an toàn, bỏ nhánh code dual-read cũ và xóa các index thừa trên mảng embedded cũ để giải phóng RAM/disk.

**Answer (EN):**
- **Expand-and-Contract with explicit `schemaVersion` (mirroring `db-015`)**: introduce a `schemaVersion` field (`1` = embedded, `2` = referenced) and provision the new collection with all required indexes before moving any records.
- **Phase 1 — Dual-read and transitional writes**: ship application code that reads based on `schemaVersion` (fetching from the new collection for `v2` and falling back to the embedded array for `v1`), while directing new writes to the new collection (or dual-writing during the rollback window).
- **Phase 2 — Throttled, idempotent background backfill**: scan `schemaVersion: 1` documents in small `_id`-range batches, copy child items via idempotent `bulkWrite` upserts, and flip parents to `schemaVersion: 2`—throttling write rate strictly so you do not spike **replica set replication lag** or WiredTiger cache eviction.
- **Phase 3 — Cleanup (Contract)**: once zero `v1` documents remain and metrics are stable, remove legacy dual-read branches, `$unset` obsolete embedded arrays if not already cleared, and drop unused indexes on the old embedded fields.

#### fu-2
**VI:** Bucket Pattern và Outlier Pattern trong MongoDB giải quyết những bài toán schema thực tế nào mà embedding/referencing thuần không tối ưu?
**EN:** What real-world schema problems do MongoDB's Bucket Pattern and Outlier Pattern solve where pure embedding or pure referencing falls short?

**Trả lời:**
- **Bucket Pattern (gom nhóm theo khung cố định)**: thay vì 1 document cho mỗi data point (hàng tỷ document nhỏ làm phình index `_id` tràn RAM) hoặc nhúng tất cả vào 1 document khổng lồ, ta gom ví dụ mỗi 100 event hoặc 1 giờ đo cảm biến vào **1 bucket document** kèm giá trị tổng hợp sẵn (`sum`, `count`, `min`, `max`) — giảm mạnh số lượng document, kích thước index và số lần đọc đĩa cho dữ liệu time-series/IoT/chat history.
- **Outlier Pattern (xử lý 1% ngoại lệ khổng lồ)**: giả sử 99% bài viết chỉ có dưới 50 comment (embed rất nhanh) nhưng 1% bài viral có 50,000 comment; ta vẫn nhúng tối đa N phần tử đầu vào document chính và đặt cờ `hasOverflow: true` — chỉ các document vượt ngưỡng mới tạo thêm overflow document liên kết ở collection phụ.
- **Lợi ích cân bằng của Outlier Pattern**: giữ nguyên tốc độ đọc **1 query duy nhất cho 99% request thông thường** mà không bị giới hạn 16MB/document đánh sập ở 1% ngoại lệ, tránh phải hy sinh hiệu năng toàn hệ thống chỉ vì vài record dị biệt.
- **Đánh đổi cần lường trước**: cả hai pattern đều đẩy thêm độ phức tạp vào tầng ứng dụng (logic phân trang xuyên bucket, xử lý khi bucket đầy hoặc cờ `hasOverflow` bật) và hạn chế khả năng chạy ad-hoc query đơn giản trực tiếp bằng công cụ BI.

**Answer (EN):**
- **Bucket Pattern (fixed-size grouping)**: instead of one document per event (billions of tiny documents bloating indexes out of RAM) or one unbounded embedded array, group e.g. 100 events or 1 hour of sensor readings into a single **bucket document** with pre-computed stats (`sum`, `count`, `min`, `max`)—dramatically shrinking index size and I/O for time-series, IoT, or chat logs.
- **Outlier Pattern (isolating the 1% mega-documents)**: when 99% of posts have under 50 comments (ideal for embedding) but 1% go viral with 50,000, embed up to `N` items in the main document and set `hasOverflow: true`, spilling excess items into linked overflow documents only for those rare outliers.
- **Why Outlier shines in practice**: 99% of reads stay single-query fast without forcing the entire application onto slower multi-query referencing, while still safely protecting against MongoDB's 16MB document ceiling.
- **Trade-offs**: both patterns push extra pagination and bucket-rollover logic into application code and make ad-hoc queries or BI reporting more awkward than flat schemas.

#### fu-3
**VI:** Đánh index lên mảng nhúng (Multikey Index) trong MongoDB hoạt động ra sao và có những giới hạn hiệu năng nào cần tránh?
**EN:** How do Multikey Indexes on embedded arrays work in MongoDB, and what performance limits should you watch out for?

**Trả lời:**
- **Cơ chế Multikey Index**: khi bạn tạo index trên một field chứa mảng (ví dụ `tags` hoặc `comments.authorId`), MongoDB tự động tạo **một index entry riêng cho từng phần tử trong mảng** trỏ về cùng một document — vì vậy 1 document chứa mảng 500 phần tử sẽ sinh ra 500 entry trong B-Tree index.
- **Giới hạn không thể index song song 2 mảng trong 1 compound index**: MongoDB **cấm** tạo compound index mà 2 field cùng là mảng trong cùng 1 document (nếu cố insert sẽ báo lỗi `cannot index parallel arrays`), vì làm vậy sẽ tạo tích Descartes `M × N` index entry làm nổ tung bộ nhớ và thời gian ghi.
- **Write amplification và document relocation**: mỗi lần `$push` thêm phần tử vào mảng nhúng đã có index, MongoDB không chỉ phải viết lại document (và có thể phải cấp phát vùng nhớ mới trong WiredTiger) mà còn cập nhật multikey index — mảng càng dài và tần suất ghi càng cao, tốc độ write càng tụt dốc.
- **Bẫy truy vấn với `$elemMatch`**: khi mảng chứa các object con (ví dụ `items: [{ sku, qty }]`), viết `{ "items.sku": "A", "items.qty": { $gt: 5 } }` sẽ khớp ngay cả khi phần tử 1 có `sku: "A"` còn phần tử 2 có `qty: 10`; phải dùng **`$elemMatch`** (`{ items: { $elemMatch: { sku: "A", qty: { $gt: 5 } } } }`) để bắt buộc cả 2 điều kiện khớp trên **cùng 1 phần tử** và giúp thu hẹp index bounds hiệu quả hơn.

**Answer (EN):**
- **How Multikey Indexes work**: indexing an array field (e.g., `tags` or `comments.authorId`) causes MongoDB to insert **one B-Tree index key per array element** pointing back to the parent document—so a document with a 500-element array generates 500 index entries.
- **No two parallel arrays in one compound index**: MongoDB explicitly forbids indexing two array fields in the same compound index (`cannot index parallel arrays`), preventing a `M × N` Cartesian explosion of index keys.
- **Write amplification on growing arrays**: every `$push` onto an indexed embedded array updates the parent document and mutates the multikey index—as arrays grow large under frequent writes, both index size and write latency degrade sharply.
- **The `$elemMatch` query pitfall**: on arrays of sub-documents (`items: [{ sku, qty }]`), querying `{ "items.sku": "A", "items.qty": { $gt: 5 } }` matches across *different* elements; use **`$elemMatch`** (`{ items: { $elemMatch: { sku: "A", qty: { $gt: 5 } } } }`) to enforce both predicates on the **same element** and tighten index scan bounds.

---

### db-013
<!-- meta: level=senior; tags=database,serverless,connection-pooling -->
**VI:** Connection Pooling là gì? Tại sao nó trở thành vấn đề đặc biệt khó trong môi trường Serverless?
**EN:** What is connection pooling, and why is it a special problem in serverless environments?

**Trả lời chi tiết:**
- **Connection Pooling**: thay vì mở 1 kết nối DB mới cho **mỗi request** (tốn chi phí đáng kể: TCP handshake, authentication, setup session — có thể tốn vài chục-vài trăm ms), app duy trì 1 **pool** gồm sẵn N kết nối đã mở, mỗi request **mượn** 1 kết nối từ pool để dùng rồi **trả lại** vào pool sau khi xong (không đóng hẳn) — giảm đáng kể overhead tạo/đóng connection liên tục, và DB cũng có **giới hạn số connection đồng thời tối đa** nên pool giúp kiểm soát không vượt quá giới hạn đó.
- **Vấn đề trong Serverless (AWS Lambda, Vercel Functions...)**: mô hình serverless **tự động scale số instance function** theo traffic — mỗi instance function khi "cold start" hoặc chạy độc lập **có thể tự tạo pool connection riêng của nó**. Nếu traffic tăng đột biến, serverless có thể spawn **hàng trăm/hàng nghìn instance đồng thời**, mỗi instance tự mở vài connection → **tổng connection tới DB vượt xa giới hạn tối đa DB chịu được** (DB truyền thống thường chỉ chịu được vài trăm connection đồng thời) — gây lỗi "too many connections" hoặc DB bị quá tải dù mỗi function riêng lẻ không làm gì nặng.
- **Khó khăn cốt lõi**: pool truyền thống hoạt động tốt khi số lượng **instance server cố định, sống lâu** (pool được tạo 1 lần, tái sử dụng xuyên suốt vòng đời lâu dài của server) — serverless phá vỡ giả định này vì instance **ngắn hạn, số lượng biến động cực mạnh theo traffic**, pool "per-instance" không còn hợp lý ở quy mô lớn.
- **Giải pháp thực tế**:
  - **Connection Pooler trung gian** (PgBouncer cho PostgreSQL, ProxySQL cho MySQL, hoặc dịch vụ managed như AWS RDS Proxy): đặt **1 pooler tập trung** giữa toàn bộ serverless function và DB thật — các function kết nối tới pooler (pooler xử lý connection tới pooler nhẹ/nhanh hơn), pooler tự quản lý 1 pool connection giới hạn cố định tới DB thật phía sau, multiplex nhiều request từ nhiều function qua số connection DB thật nhỏ hơn nhiều.
  - **HTTP-based database driver** (Neon, PlanetScale, Supabase cung cấp driver giao tiếp qua HTTP/WebSocket thay vì TCP connection truyền thống) — tránh hoàn toàn vấn đề connection limit kiểu cũ vì không giữ 1 TCP connection cố định per-request theo kiểu truyền thống.
  - Giảm **connection pool size per-instance xuống rất nhỏ** (1-2) kết hợp với timeout ngắn để giải phóng connection nhanh, giảm thiểu tổng connection đồng thời ở mức chấp nhận được.

**Detailed answer (EN):**
- **Connection Pooling**: instead of opening a brand-new database connection for **every request** (which incurs significant overhead—TCP handshake, authentication, session setup, often taking tens to hundreds of milliseconds), the application maintains a **pool** of N pre-established connections. Each request **borrows** a connection from the pool and **returns** it once finished rather than closing it—sharply reducing connection churn and helping respect the database's **maximum concurrent connection limit**.
- **Why it is uniquely challenging in Serverless (AWS Lambda, Vercel Functions, etc.)**: serverless runtimes **autoscale function instances dynamically** with traffic, and each cold-started or concurrent instance **maintains its own independent connection pool**. During a traffic burst, the platform can spin up **hundreds or thousands of concurrent instances**, each opening even a few connections → **aggregate connections rapidly exceed what the database can tolerate** (traditional databases typically handle only a few hundred concurrent connections well), triggering `"too many connections"` errors or exhausting DB resources even though each individual function does minimal work.
- **Core mismatch**: traditional connection pools are built for a **fixed, long-lived set of server instances** (the pool is initialized once and reused across the server's lifetime). Serverless breaks that assumption with **short-lived instances whose count fluctuates wildly with traffic**, making per-instance pooling untenable at scale.
- **Practical solutions**:
  - **External Connection Pooler** (PgBouncer for PostgreSQL, ProxySQL for MySQL, or managed proxies like AWS RDS Proxy): place a **centralized pooler** between all serverless functions and the actual database. Functions open lightweight connections to the pooler, which manages a tightly bounded pool of real database connections behind it—multiplexing requests from many functions onto far fewer backend connections.
  - **HTTP-based database drivers** (provided by Neon, PlanetScale, Supabase over HTTP/WebSockets rather than classic TCP connections)—completely avoiding traditional TCP connection-limit exhaustion since requests do not hold persistent per-instance TCP connections.
  - **Keep per-instance pool size minimal** (1–2 connections) paired with aggressive idle timeouts so connections are released promptly, keeping total concurrent connections within safe limits.

**Follow-up:**

#### fu-1
**VI:** PgBouncer có 3 chế độ pooling (`session`, `transaction`, `statement`) — khác biệt cốt lõi là gì và khi bật `transaction` mode cần cẩn thận những tính năng PostgreSQL nào?
**EN:** What are the core differences among PgBouncer's three pooling modes (`session`, `transaction`, `statement`), and which PostgreSQL features require care in `transaction` mode?

**Trả lời:**
- **Session mode**: gắn cố định 1 kết nối DB thật cho 1 client suốt từ lúc kết nối đến khi ngắt — hỗ trợ 100% tính năng PostgreSQL nhưng tỷ lệ multiplex thấp, chỉ giảm được chi phí bắt tay kết nối chứ không giải quyết tốt bài toán hàng nghìn serverless client.
- **Transaction mode (chuẩn mực production)**: chỉ mượn kết nối DB thật trong đúng phạm vi một transaction (`BEGIN` → `COMMIT`/`ROLLBACK`) rồi lập tức trả về pool cho client khác dùng — đạt tỷ lệ nén hàng nghìn client xuống vài chục kết nối DB thật, tối ưu nhất cho microservices và serverless.
- **Statement mode**: trả kết nối về pool sau từng câu SQL đơn lẻ — không chạy được transaction nhiều câu lệnh (`BEGIN ... COMMIT`), hầu như chỉ dùng cho workload chỉ đọc đơn lệnh rất đặc thù.
- **Cạm bẫy khi dùng `transaction` mode**: mọi state gắn với session đều bị mất hoặc rò rỉ sang client khác — gồm `SET` biến session (phải đổi sang `SET LOCAL` trong transaction), `LISTEN`/`NOTIFY`, session-level `pg_advisory_lock` (phải đổi sang `pg_advisory_xact_lock`), `TEMP TABLE` (phải dùng `ON COMMIT DROP`), và với PgBouncer cũ (< 1.21) phải tắt protocol-level prepared statements (từ PgBouncer 1.21+ đã hỗ trợ `max_prepared_statements` trong transaction mode).

**Answer (EN):**
- **Session mode**: pins one backend DB connection to a client for its entire lifetime—100% compatible with all PostgreSQL features, but offers minimal multiplexing and does not rescue thousands of concurrent serverless clients.
- **Transaction mode (the production standard)**: assigns a backend connection only for the duration of a single transaction (`BEGIN` through `COMMIT`/`ROLLBACK`) and immediately recycles it—multiplexing thousands of client connections onto a few dozen real DB connections.
- **Statement mode**: returns the backend connection after every individual SQL statement—disallowing multi-statement transactions and making it viable only for specialized single-statement read workloads.
- **Session-state caveats in `transaction` mode**: avoid session-scoped state because subsequent statements may land on a different backend—replace `SET` with `SET LOCAL`, avoid `LISTEN`/`NOTIFY`, use `pg_advisory_xact_lock` instead of session advisory locks, create temp tables with `ON COMMIT DROP`, and either upgrade to PgBouncer 1.21+ (with `max_prepared_statements`) or disable protocol-level prepared statements on older versions.

#### fu-2
**VI:** Làm sao tính kích thước connection pool (`pool_size`) hợp lý? Tại sao đặt pool quá lớn (ví dụ 500 connection) lại khiến PostgreSQL chậm ĐI thay vì nhanh lên?
**EN:** How do you properly size a database connection pool, and why can making the pool too large (e.g., 500 connections) make PostgreSQL *slower* instead of faster?

**Trả lời:**
- **Ngộ nhận "nhiều connection = nhanh hơn"**: mỗi kết nối PostgreSQL là một OS process riêng (tốn vài MB RAM + bộ nhớ snapshot nội bộ); khi số kết nối **đồng thời đang active** vượt xa số CPU core của DB server, hệ điều hành tốn phần lớn thời gian cho **context switching**, tranh chấp spinlock/LWLock nội bộ (ProcArray, buffer mapping) và làm tràn CPU cache → throughput thực tế tụt dốc mạnh.
- **Công thức tham chiếu thực tế (HikariCP / PostgreSQL rule of thumb)**: số kết nối active tối ưu thường chỉ xấp xỉ `(CPU_cores × 2) + effective_spindle_count` (với SSD hiện đại thường nằm quanh **2× đến 4× số vCPU** của DB, ví dụ DB 16 vCPU chạy tối ưu nhất ở khoảng 30–60 backend connections thay vì 500!).
- **Xếp hàng ở pooler tốt hơn tranh chấp trong DB**: khi traffic tăng đột biến, để request chờ vài mili-giây trong hàng đợi nhẹ của PgBouncer/app pool (nhờ Little's Law, query chạy xong nhanh thì queue xả rất nhanh) luôn cho throughput cao hơn và tail latency ổn định hơn việc thả 500 query cùng chạy tranh CPU trong Postgres.
- **Phân bổ tổng ngân sách kết nối**: tính tổng `số_instance_app × pool_size_mỗi_instance` (hoặc `default_pool_size` trên PgBouncer) luôn phải nhỏ hơn `max_connections` của DB (chừa sẵn slot cho admin/superuser, monitoring, migration và replication), rồi tinh chỉnh lại dựa trên benchmark thực tế và biểu đồ CPU/wait events của DB.

**Answer (EN):**
- **Why oversized pools hurt performance**: each PostgreSQL connection spawns a backend OS process consuming RAM and snapshot overhead; once *active* concurrent connections far exceed DB CPU cores, throughput collapses due to OS **context switching**, CPU cache thrashing, and internal `LWLock`/buffer-manager contention.
- **Practical sizing baseline**: the classic HikariCP rule of thumb (`connections ≈ (core_count × 2) + effective_spindle_count`, typically **2×–4× vCPUs** on modern NVMe SSDs) holds surprisingly well—a 16-vCPU database often peaks around 30–60 active connections, not 500.
- **Queuing in the pooler beats thrashing the DB**: under traffic spikes, briefly queuing requests in a lightweight pooler lets each active query finish fast without contention, delivering higher aggregate throughput and lower P99 latency than letting hundreds of queries fight over the same cores.
- **Budgeting across services**: ensure `instances × per_instance_pool_size` (or PgBouncer's `default_pool_size`) stays safely below PostgreSQL's `max_connections`—reserving headroom for migrations, replication, monitoring, and superuser access—and validate with load tests watching DB wait events.

#### fu-3
**VI:** Pool exhaustion (cạn kiệt connection pool) và connection leak xảy ra thế nào khi có sự cố chậm cục bộ, và cần cấu hình những timeout nào để ngăn sập dây chuyền?
**EN:** How do connection leaks and pool exhaustion trigger cascading outages during partial slowdowns, and which timeouts prevent them?

**Trả lời:**
- **Hiệu ứng domino từ một query chậm**: chỉ cần 1 endpoint ít dùng chạy query mất 15 giây (hoặc gọi API bên ngoài trong lúc đang mở transaction giữ connection) gặp traffic tăng, toàn bộ connection trong pool nhanh chóng bị chiếm hết → mọi endpoint khỏe mạnh khác (kể cả login, health check) đều bị treo chờ mượn connection và trả 504 hàng loạt.
- **Connection leak phổ biến**: mở transaction/client thủ công (`pool.connect()`) nhưng quên gọi `release()` trong khối `finally` khi có exception, hoặc ORM stream/cursor không được đóng sạch — khiến số connection khả dụng rò rỉ dần tới 0 sau vài giờ chạy.
- **Bộ 4 timeout sống còn cần cấu hình đồng bộ**: (1) `connectionTimeout` / `acquireTimeout` ở app pool (ví dụ 2–5 giây để fail fast khi cạn pool), (2) **`statement_timeout`** ở DB (ví dụ 5–15 giây để tự kill query chạy lạc), (3) **`idle_in_transaction_session_timeout`** (ví dụ 10–30 giây để cắt các transaction quên commit/rollback), và (4) `lock_timeout` (2–5 giây).
- **Cô lập tài nguyên (Bulkhead pattern)**: tách connection pool riêng (hoặc định tuyến sang Read Replica riêng) cho các workload nặng/báo cáo/batch job so với đường OLTP user-facing, đồng thời gắn metric cảnh báo ngay khi tỷ lệ `pool_in_use / pool_max > 80%` hoặc `pool_wait_count > 0`.

**Answer (EN):**
- **How one slow path takes down the whole app**: if a single slow query (or an outbound HTTP call accidentally placed inside an open transaction) holds connections for 15 seconds under load, it saturates the pool and starves completely unrelated healthy endpoints—turning a localized slowdown into a full outage.
- **Common connection leaks**: manually checking out a connection (`pool.connect()`) without releasing it in a `finally` block on error, or leaving streaming cursors/transactions unclosed, slowly drains the pool to zero over hours.
- **Four essential timeouts to set together**: (1) app-side pool `acquireTimeout` (e.g., 2–5s) to fail fast instead of piling up requests, (2) DB **`statement_timeout`** (e.g., 5–15s) to kill runaway queries, (3) **`idle_in_transaction_session_timeout`** (10–30s) to terminate abandoned transactions, and (4) `lock_timeout` (2–5s).
- **Bulkhead isolation and alerting**: separate pools (and ideally read replicas) for heavy analytics/batch jobs vs. latency-sensitive OLTP traffic, and alert early when pool utilization crosses 80% or wait-queue depth rises above zero.

---

### db-014
<!-- meta: level=senior; tags=sql,query-optimization,postgresql -->
**VI:** Giải thích cách dùng `EXPLAIN`/`EXPLAIN ANALYZE` để tối ưu 1 câu query chạy chậm. Các dấu hiệu cần chú ý trong output?
**EN:** How do you use EXPLAIN/EXPLAIN ANALYZE to optimize a slow query? What signs to look for?

**Trả lời chi tiết:**
- **`EXPLAIN`**: hiển thị **query plan** — cách DB **dự định** thực thi câu query (thứ tự join, loại scan dùng cho mỗi bảng, index nào được chọn...) **mà không thực sự chạy** query. **`EXPLAIN ANALYZE`**: thực sự **chạy** query và trả về cả **số liệu thực tế** (thời gian thực chạy mỗi bước, số row thực tế xử lý) kèm plan — hữu ích hơn để tìm bottleneck thật, nhưng cần cẩn thận với query có `UPDATE/DELETE` (vì nó **thực sự thực thi** lệnh, không chỉ "giả lập" — nên dùng kèm transaction + rollback nếu muốn EXPLAIN ANALYZE 1 câu lệnh ghi dữ liệu mà không muốn ảnh hưởng thật).
- **Các dấu hiệu cần chú ý trong output (PostgreSQL)**:
  - **`Seq Scan` (Sequential/Full Table Scan)** trên bảng lớn: DB phải đọc **toàn bộ** bảng để tìm row thỏa điều kiện — dấu hiệu rõ ràng **thiếu index** phù hợp cho điều kiện `WHERE`/`JOIN` đó (hoặc index có nhưng DB cố tình không dùng vì lý do khác, xem điểm dưới).
  - **`Index Scan` / `Index Only Scan`**: tốt hơn Seq Scan nhiều — DB dùng index để tìm trực tiếp row cần, không cần đọc hết bảng; `Index Only Scan` còn tốt hơn nữa vì toàn bộ dữ liệu cần có sẵn ngay trong index, không cần đọc thêm heap/table data.
  - **So sánh `estimated rows` (ước lượng của query planner) vs `actual rows` (số liệu thật từ EXPLAIN ANALYZE)**: chênh lệch lớn là dấu hiệu **statistics của DB bị lỗi thời** (query planner dựa vào statistics để quyết định dùng index hay scan toàn bảng — statistics cũ dẫn tới quyết định sai, ví dụ chọn Seq Scan dù thực tế Index Scan sẽ nhanh hơn nhiều) — cần chạy `ANALYZE table_name` để DB cập nhật lại statistics.
  - **Thời gian (`cost`/`actual time`) tập trung chủ yếu ở 1 bước cụ thể** trong plan (ví dụ 1 Sort hoặc Nested Loop Join tốn 90% tổng thời gian) — đây chính là bước cần tối ưu đầu tiên (thêm index phù hợp, viết lại logic query, hoặc tăng `work_mem` nếu bottleneck là sort/hash tốn memory phải spill ra disk).
  - **Loại Join được chọn** (`Nested Loop`, `Hash Join`, `Merge Join`) — mỗi loại phù hợp với tình huống khác nhau (Nested Loop tốt khi 1 bên rất nhỏ, tệ khi cả 2 bên lớn và thiếu index; Hash Join thường tốt cho bảng lớn không có index phù hợp nhưng tốn memory để build hash table).
- **Quy trình tối ưu thực tế**: (1) chạy `EXPLAIN ANALYZE` để tìm bước tốn thời gian nhất, (2) xác định nguyên nhân (thiếu index? statistics cũ? query viết chưa tối ưu — ví dụ dùng `SELECT *` thừa cột, subquery không cần thiết, hàm áp lên cột index làm mất khả năng dùng index đó?), (3) thử fix (thêm index, viết lại query, `ANALYZE` lại statistics), (4) chạy lại `EXPLAIN ANALYZE` để xác nhận cải thiện thực sự, không chỉ dựa vào "cảm giác nhanh hơn".

**Detailed answer (EN):**
- **`EXPLAIN`**: outputs the **query execution plan**—how the database **intends** to execute the query (join order, scan method per table, selected indexes, etc.) **without actually running it**. **`EXPLAIN ANALYZE`**: actually **executes** the query and reports **real runtime metrics** (actual execution time per step, actual rows processed) alongside the plan—far more useful for pinpointing real bottlenecks. Use caution with `UPDATE`/`DELETE` queries because `EXPLAIN ANALYZE` **actually runs the mutation** (not a dry run)—wrap write queries inside a transaction and `ROLLBACK` if you want to profile them without persisting changes.
- **Key warning signs to look for in the output (PostgreSQL)**:
  - **`Seq Scan` (Sequential / Full Table Scan)** on a large table: the DB reads the **entire table** to find matching rows—a clear indicator of a **missing index** for the `WHERE`/`JOIN` predicate (or an existing index the planner deliberately ignored; see below).
  - **`Index Scan` / `Index Only Scan`**: vastly better than `Seq Scan`—the DB uses an index to locate target rows directly without scanning the whole table; `Index Only Scan` is even better because all requested columns are already satisfied from the index without additional heap/table fetches.
  - **Large gap between `estimated rows` (planner estimate) and `actual rows` (measured by `EXPLAIN ANALYZE`)**: signals **stale database statistics**. Because the query planner relies on table statistics to decide between an index scan and a sequential scan, outdated statistics lead to poor plans (e.g., picking `Seq Scan` when `Index Scan` would be much faster)—run `ANALYZE table_name` to refresh statistics.
  - **Cost / `actual time` concentrated in one specific node** of the plan (e.g., a single Sort or Nested Loop Join consuming 90% of total runtime): optimize that step first by adding an appropriate index, rewriting the query logic, or increasing `work_mem` if the bottleneck is a sort/hash spilling to disk due to insufficient memory.
  - **Selected Join algorithm** (`Nested Loop`, `Hash Join`, `Merge Join`): each suits different data shapes—`Nested Loop` works well when one side is very small but performs poorly when both sides are large without indexes; `Hash Join` is generally strong for large unindexed tables but requires memory to build the hash table.
- **Practical optimization workflow**: (1) run `EXPLAIN ANALYZE` to isolate the slowest step, (2) identify the root cause (missing index? stale statistics? suboptimal SQL—such as unnecessary `SELECT *`, avoidable subqueries, or applying a function to an indexed column?), (3) apply a fix (add index, rewrite query, run `ANALYZE`), and (4) re-run `EXPLAIN ANALYZE` to verify measurable improvement rather than relying on "it feels faster."

**Follow-up:**

#### fu-1
**VI:** Tại sao áp dụng hàm hoặc ép kiểu lên cột trong `WHERE` (ví dụ `WHERE YEAR(created_at) = 2026`, `LOWER(email) = ...`) làm vô hiệu hóa index, và các cách sửa tối ưu là gì?
**EN:** Why does wrapping an indexed column in a function or implicit cast in `WHERE` (e.g., `YEAR(created_at) = 2026`, `LOWER(email) = ...`) disable B-Tree index usage, and how do you fix it?

**Trả lời:**
- **Nguyên lý SARGable (Search ARGument-able)**: B-Tree index sắp xếp theo **giá trị gốc được lưu trữ** của cột; khi viết `WHERE EXTRACT(YEAR FROM created_at) = 2026` hoặc `WHERE price * 1.1 > 100`, DB không thể suy ngược ra khoảng tìm kiếm trên B-Tree nên buộc phải chạy hàm trên từng dòng → rơi về `Seq Scan` (hoặc full index scan).
- **Bẫy ngầm hay bỏ sót — Implicit Type Cast**: truyền chuỗi `'12345'` so sánh với cột `BIGINT` hoặc ngược lại truyền số `12345` so sánh với cột `VARCHAR` (ví dụ `phone = 84901234567`) buộc DB ngầm ép kiểu cột `VARCHAR` sang số trên từng dòng, vô hiệu hóa hoàn toàn index trên `phone` dù câu SQL không hề gọi hàm tường minh!
- **Cách sửa 1 — Viết lại thành range/phép toán trên hằng số (SARGable)**: đổi `YEAR(created_at) = 2026` thành `created_at >= '2026-01-01' AND created_at < '2027-01-01'`, đổi `price * 1.1 > 100` thành `price > 100 / 1.1` — tận dụng trực tiếp B-Tree index sẵn có.
- **Cách sửa 2 — Expression / Functional Index**: khi không thể viết lại thành range (như tìm kiếm không phân biệt hoa thường `LOWER(email) = 'a@b.com'` hoặc trích xuất key từ `JSONB`), tạo **Expression Index** `CREATE INDEX idx_users_lower_email ON users (LOWER(email))` (hoặc dùng `citext`/case-insensitive collation), đảm bảo biểu thức trong `WHERE` khớp chính xác với định nghĩa index.

**Answer (EN):**
- **Why non-SARGable predicates break B-Tree seeks**: a B-Tree orders entries by the column's **raw stored values**; expressions like `EXTRACT(YEAR FROM created_at) = 2026` or `price * 1.1 > 100` force the engine to evaluate the expression per row instead of seeking a key range, degrading to a `Seq Scan`.
- **Hidden culprit — implicit type casts**: comparing a `VARCHAR` column like `phone` against an unquoted integer (`WHERE phone = 84901234567`) forces an implicit cast on every row's column value, silently disabling the index even though no function appears in the SQL.
- **Fix 1 — Rewrite into SARGable predicates**: transform `YEAR(created_at) = 2026` into `created_at >= '2026-01-01' AND created_at < '2027-01-01'`, and move arithmetic to the constant side (`price > 100 / 1.1`) so the existing B-Tree index is used directly.
- **Fix 2 — Expression (Functional) Indexes**: when a transformation cannot be rewritten as a range (e.g., case-insensitive `LOWER(email)` lookups or `JSONB` field extraction), create a matching expression index (`CREATE INDEX ON users (LOWER(email))`) or use a case-insensitive collation/`citext`.

#### fu-2
**VI:** Khi chạy `EXPLAIN (ANALYZE, BUFFERS)` trong PostgreSQL, những chỉ số nào (`shared hit`, `shared read`, `Rows Removed by Filter`, `Heap Fetches`, `Sort Method`) nói lên sự thật về bottleneck?
**EN:** When reading PostgreSQL's `EXPLAIN (ANALYZE, BUFFERS)`, what do `shared hit`, `shared read`, `Rows Removed by Filter`, `Heap Fetches`, and `Sort Method` reveal about bottlenecks?

**Trả lời:**
- **`Buffers: shared hit` vs `shared read`**: `shared hit` là số page 8KB đọc từ RAM (`shared_buffers`), còn `shared read` là số page phải đọc từ OS/disk — luôn thêm `BUFFERS` khi debug vì một câu query có `actual time` nhanh ở lần chạy thứ 2 (warm cache) nhưng chạm tới **50,000 buffers** vẫn là quả bom CPU/I/O dưới tải production.
- **`Rows Removed by Filter` cao bất thường**: nghĩa là DB đọc rất nhiều dòng từ index hoặc heap rồi mới lọc bỏ phần lớn ở tầng `Filter` — dấu hiệu thiếu cột trong **composite index** (chỉ có điều kiện đầu nằm trong `Index Cond`, điều kiện sau phải lọc thủ công trên heap).
- **`Heap Fetches` trên `Index Only Scan`**: lý tưởng phải bằng `0` (hoặc rất nhỏ); nếu `Heap Fetches` gần bằng `actual rows`, Visibility Map của bảng đang cũ do bảng update nhiều mà `autovacuum` chưa kịp dọn, khiến `Index Only Scan` thực chất chậm gần ngang `Index Scan` thường.
- **`Sort Method: external merge Disk` hoặc `Hash Batches > 1`**: cảnh báo thao tác `Sort`/`Hash` đã vượt quá `work_mem` và phải **tràn dữ liệu ra đĩa tạm** — cách xử lý tốt nhất là thêm index khớp thứ tự `ORDER BY` để bỏ hẳn bước Sort, hoặc tăng `work_mem` có kiểm soát cho truy vấn đó.

**Answer (EN):**
- **`Buffers: shared hit` vs. `shared read`**: `shared hit` counts 8KB pages served from PostgreSQL's `shared_buffers`, while `shared read` counts OS/disk reads—always include `BUFFERS`, because a query that looks fast on a warm cache yet touches **50,000 buffers** will still crush CPU and I/O under production concurrency.
- **High `Rows Removed by Filter`**: indicates the engine scanned many candidate rows only to discard most of them after fetching from the heap—a classic clue that your index covers only part of the `WHERE` clause and needs a better **composite index**.
- **Non-zero `Heap Fetches` on `Index Only Scan`**: ideally `0`; if `Heap Fetches` approaches `actual rows`, the table's Visibility Map is stale (heavy writes outpacing `autovacuum`), negating the main benefit of a covering index.
- **`Sort Method: external merge Disk` or `Hash Batches > 1`**: signals that sorting or hashing exceeded `work_mem` and **spilled to temporary disk files**—fix by adding an index matching the `ORDER BY` to eliminate the sort, or raising `work_mem` selectively.

#### fu-3
**VI:** Tại sao PostgreSQL query planner đôi khi vẫn chọn `Seq Scan` ngay cả khi bảng đã có index hợp lệ trên cột trong `WHERE`?
**EN:** Why does PostgreSQL's query planner sometimes choose a `Seq Scan` even when a valid index exists on the filtered column?

**Trả lời:**
- **Độ chọn lọc thấp (low selectivity)**: khi điều kiện lọc khớp phần lớn bảng (ví dụ `WHERE status = 'completed'` chiếm >10–20% tổng số row), đọc tuần tự `Seq Scan` một mạch rẻ hơn rất nhiều so với việc nhảy ngẫu nhiên (random I/O) qua index rồi quay lại đọc gần hết các heap page (thậm chí đọc lặp cùng 1 page nhiều lần).
- **Bảng quá nhỏ**: với bảng chỉ vài trăm row (vài page 8KB), đọc thẳng 1–2 heap page bằng `Seq Scan` nhanh hơn duyệt qua cả B-Tree root → leaf rồi mới vào heap.
- **Cấu hình `random_page_cost` lỗi thời cho SSD**: mặc định PostgreSQL đặt `random_page_cost = 4.0` và `seq_page_cost = 1.0` (thiết kế cho ổ cứng HDD xoay thời xưa); trên SSD/NVMe hiện đại nơi random I/O gần nhanh bằng sequential I/O, hạ `random_page_cost` xuống **`1.1`–`1.3`** giúp planner chọn Index Scan chính xác hơn nhiều.
- **Thống kê cũ hoặc hai cột tương quan (correlated columns)**: nếu `ANALYZE` chưa chạy sau đợt nạp dữ liệu lớn, hoặc hai cột phụ thuộc nhau (ví dụ `city = 'HCM' AND district = 'Q1'`) khiến planner nhân xác suất độc lập ra ước lượng sai lệch hàng trăm lần → chạy `ANALYZE` và tạo **`CREATE STATISTICS`** (extended statistics) trên nhóm cột tương quan.

**Answer (EN):**
- **Low predicate selectivity**: if a filter matches a large slice of the table (e.g., `status = 'completed'` covering >10–20% of rows), a sequential read across the heap is genuinely faster than random I/O bouncing between index leaves and heap pages.
- **Tiny tables**: when a table fits in just a few 8KB pages, scanning the heap directly beats traversing B-Tree levels plus fetching the heap.
- **HDD-era `random_page_cost` defaults on SSDs**: PostgreSQL defaults `random_page_cost = 4.0` against `seq_page_cost = 1.0`; on modern NVMe/SSDs where random reads are nearly as fast as sequential reads, lowering `random_page_cost` to **`1.1`–`1.3`** dramatically improves index selection.
- **Stale or correlated statistics**: outdated `ANALYZE` stats—or correlated columns like `city` and `district` where multiplying independent selectivities severely misestimates row counts—mislead the cost model; run `ANALYZE` and add **`CREATE STATISTICS`** for dependent column pairs.

#### fu-4
**VI:** Tại sao phân trang sâu bằng `OFFSET` (`OFFSET 100000 LIMIT 20`) ngày càng chậm, và Keyset (Cursor) Pagination tối ưu ra sao?
**EN:** Why does deep `OFFSET` pagination (`OFFSET 100000 LIMIT 20`) degrade linearly, and how does Keyset (Cursor) Pagination solve it?

**Trả lời:**
- **Chi phí ẩn của `OFFSET`**: ngay cả khi có index trên `created_at`, `ORDER BY created_at DESC OFFSET 100000 LIMIT 20` vẫn buộc DB phải quét, đọc và **vứt bỏ toàn bộ 100,000 dòng đầu tiên** chỉ để lấy 20 dòng tiếp theo — độ phức tạp tăng tuyến tính `O(OFFSET + LIMIT)`, gây tốn CPU và làm bẩn buffer cache.
- **Lỗi trùng hoặc sót bản ghi khi dữ liệu thay đổi**: nếu có bài viết mới được insert trong lúc user đang chuyển từ trang 1 sang trang 2, toàn bộ vị trí offset bị trượt đi làm user thấy lại dòng đã xem ở trang trước hoặc bỏ sót dòng mới.
- **Keyset (Cursor) Pagination với `O(log N)` ổn định**: dùng giá trị cuối của trang trước làm mốc lọc trực tiếp trên B-Tree — ví dụ `WHERE (created_at, id) < ($last_ts, $last_id) ORDER BY created_at DESC, id DESC LIMIT 20` kết hợp composite index `(created_at DESC, id DESC)`; DB nhảy thẳng tới vị trí cursor trong vài mili-giây dù ở trang thứ 10,000 và không bị trượt dòng khi có insert mới (cột `id` làm tie-breaker khi nhiều dòng trùng `created_at`).
- **Đánh đổi UX cần cân nhắc**: Keyset Pagination không hỗ trợ nhảy thẳng tới "trang số 47" (chỉ mạnh cho Previous/Next và Infinite Scroll); nếu UI bắt buộc phải nhảy trang ngẫu nhiên, cần giới hạn độ sâu trang tối đa hoặc dùng deferred join (`SELECT t.* FROM tbl t JOIN (SELECT id FROM tbl ORDER BY ... OFFSET ... LIMIT 20) s USING (id)`) để chỉ quét covering index gọn nhẹ trước khi fetch cột nặng.

**Answer (EN):**
- **Linear scan cost of `OFFSET`**: even with an index on `created_at`, `OFFSET 100000 LIMIT 20` forces the database to traverse and **discard 100,000 rows** before returning 20—degrading linearly (`O(OFFSET + LIMIT)`) in latency, CPU, and buffer churn.
- **Row drift on live datasets**: when new rows are inserted while a user paginates, numeric offsets shift—causing duplicate items or skipped records across page boundaries.
- **Constant-time Keyset (Cursor) Pagination**: pass the last seen sort key as a predicate—`WHERE (created_at, id) < ($last_ts, $last_id) ORDER BY created_at DESC, id DESC LIMIT 20` backed by a composite index `(created_at DESC, id DESC)` (with `id` as a deterministic tie-breaker). The database seeks straight to the cursor in `O(log N)` even at page 10,000 and stays immune to row drift.
- **UX trade-off and fallback**: cursor pagination excels for infinite scroll and Next/Previous navigation but cannot jump directly to arbitrary page numbers like "Page 47"; where random page jumps are mandatory, cap maximum page depth or use a **deferred join** (paginating IDs via a slim covering index before joining full columns).

---

### db-015
<!-- meta: level=senior; tags=database,migration,devops -->
**VI:** Làm sao thực hiện 1 schema migration (ví dụ thêm cột NOT NULL, đổi tên cột) trên production mà không gây downtime?
**EN:** How do you perform a schema migration (e.g., adding a NOT NULL column, renaming a column) on production with zero downtime?

**Trả lời chi tiết:**
- **Vấn đề cốt lõi**: nhiều thao tác schema migration tưởng đơn giản (`ALTER TABLE ADD COLUMN NOT NULL`, đổi tên cột, đổi kiểu dữ liệu) có thể **lock toàn bộ bảng** trong lúc DB phải rewrite toàn bộ data hiện có để áp dụng thay đổi (đặc biệt với bảng lớn hàng chục triệu row) — mọi read/write vào bảng đó bị chặn tới khi xong, gây downtime thực sự dù chỉ là "1 câu lệnh ALTER đơn giản". Và vì app thường **deploy code mới cùng lúc với migration**, có 1 khoảng thời gian **code cũ và code mới cùng chạy song song** (rolling deploy) cần cả 2 version code đều hoạt động đúng với schema ở đúng thời điểm đó.
- **Thêm cột NOT NULL an toàn (ví dụ thêm cột `status` bắt buộc)** — chia thành nhiều bước nhỏ, mỗi bước deploy riêng, không gây lock lâu:
  1. Thêm cột **nullable** trước (không có `NOT NULL`, có thể kèm `DEFAULT` nếu DB hỗ trợ thêm default không rewrite toàn bảng — PostgreSQL 11+/MySQL 8+ hỗ trợ tốt việc này cho default giá trị cố định).
  2. Deploy code mới để **ghi giá trị cho cột này ở mọi write mới** (code cũ vẫn chạy bình thường vì cột đang nullable, không bắt buộc).
  3. Chạy **backfill** dữ liệu cho các row cũ đã tồn tại trước đó — theo **batch nhỏ** (ví dụ 1000 row/lần, có sleep giữa các batch) để tránh tải nặng/lock lâu, **không chạy 1 câu `UPDATE` khổng lồ cho toàn bảng cùng lúc**.
  4. Sau khi xác nhận **100% row đã có giá trị**, mới chạy `ALTER TABLE ... SET NOT NULL` (bước này giờ chỉ cần verify constraint, không cần rewrite data vì data đã đầy đủ sẵn).
- **Đổi tên cột an toàn (ví dụ `old_name` → `new_name`)** — không đổi tên trực tiếp 1 lần (sẽ làm code cũ đang chạy query theo tên cũ bị lỗi ngay nếu deploy không đồng bộ tuyệt đối):
  1. Thêm cột mới `new_name` (không xóa `old_name`).
  2. Deploy code ghi vào **cả 2 cột** mỗi lần write (dual write), đọc vẫn ưu tiên cột cũ.
  3. Backfill dữ liệu từ `old_name` sang `new_name` cho row cũ.
  4. Deploy code **chuyển hẳn sang đọc/viết `new_name`**, ngừng đụng tới `old_name`.
  5. Sau khi chắc chắn không còn code nào phụ thuộc `old_name` (và qua 1 khoảng thời gian an toàn để rollback nếu cần), mới `DROP COLUMN old_name`.
- **Nguyên tắc chung xuyên suốt**: migration an toàn luôn **tách biệt thay đổi schema và thay đổi dữ liệu thành các bước nhỏ, mỗi bước tương thích ngược (backward-compatible)** với cả code cũ đang chạy trong lúc rolling deploy — không bao giờ có 1 bước nào mà tại đó code cũ hoặc code mới sẽ lỗi ngay nếu chạy đồng thời. Với migration phức tạp/table rất lớn trên MySQL, công cụ như **`gh-ost`/`pt-online-schema-change`** tự động hóa kỹ thuật tạo bảng shadow + copy dữ liệu dần + swap bảng cuối cùng để tránh lock, thay vì tự viết tay toàn bộ quy trình.

**Detailed answer (EN):**
- **Core problem**: many seemingly simple schema migrations (`ALTER TABLE ADD COLUMN NOT NULL`, renaming a column, changing a column's data type) can **lock the entire table** while the database rewrites existing data to apply the change (especially costly on tables with tens of millions of rows)—blocking all reads and writes until completion and causing real downtime from a "single simple ALTER." Moreover, during **rolling deployments**, **old and new code versions run concurrently** for a period, meaning both versions must work cleanly against the live schema at every step.
- **Safely adding a `NOT NULL` column (e.g., a required `status` column)** — split into small, separately deployed steps that avoid long locks:
  1. Add the column as **nullable** first (without `NOT NULL`, optionally with a constant `DEFAULT` if the DB supports metadata-only defaults without rewriting the table—PostgreSQL 11+ and MySQL 8+ handle constant defaults cleanly).
  2. Deploy updated code that **populates the column on all new writes** (old code continues running normally because the column is still nullable).
  3. **Backfill** existing historical rows in **small batches** (e.g., 1,000 rows per batch with short sleeps between batches) to avoid heavy load and long locks—**never run a single giant `UPDATE` across the whole table at once**.
  4. Once you confirm **100% of rows have values**, run `ALTER TABLE ... SET NOT NULL` (this step now only verifies the constraint without rewriting table data since every row is already populated).
- **Safely renaming a column (e.g., `old_name` → `new_name`)** — never rename directly in one step (old code querying `old_name` will immediately error unless code and schema cut over in exact lockstep):
  1. Add the new column `new_name` (without dropping `old_name`).
  2. Deploy code that writes to **both columns** on every write (dual-write), while reads still prefer `old_name`.
  3. Backfill historical rows from `old_name` into `new_name`.
  4. Deploy code that **switches reads and writes completely to `new_name`**, ceasing all use of `old_name`.
  5. Once certain no running code still depends on `old_name` (and after a safe rollback window), execute `DROP COLUMN old_name`.
- **Overarching principle**: safe zero-downtime migrations always **decouple schema changes from data changes into small, backward-compatible steps** so both old and new code versions run cleanly during rolling deploys—there is never an intermediate state where either version breaks. For complex migrations on massive MySQL tables, tools like **`gh-ost` or `pt-online-schema-change`** automate creating a shadow table, incrementally copying rows, and atomically swapping tables at the end to avoid locks instead of hand-rolling the entire workflow.

**Follow-up:**

#### fu-1
**VI:** Nếu phát hiện bug giữa chừng trong quá trình zero-downtime migration (ví dụ ở bước 2), làm sao rollback an toàn mà không làm mất dữ liệu mới ghi hoặc phải chạy `down()` phá hủy?
**EN:** If a bug surfaces midway through a zero-downtime migration (e.g., at step 2), how do you roll back safely without losing newly written data or running destructive `down()` migrations?

**Trả lời:**
- **Roll back bằng deploy code, KHÔNG chạy `DROP COLUMN` ngay**: nhờ mô hình Expand-and-Contract giữ schema luôn tương thích ngược (cột cũ vẫn còn nguyên vẹn và được ghi đầy đủ), khi phát hiện bug ở code mới ta chỉ cần **revert bản deploy ứng dụng** về version trước — cột mới và dữ liệu đã backfill cứ nằm yên vô hại trên DB.
- **Tại sao chạy `down()` migration trên production cực rủi ro**: lệnh `ALTER TABLE DROP COLUMN` vừa có thể lấy `ACCESS EXCLUSIVE` lock làm tắc traffic, vừa **xóa vĩnh viễn** dữ liệu mới phát sinh trong vài phút chạy bản lỗi, khiến việc điều tra nguyên nhân (post-mortem) hoặc chạy lại migration trở nên bất khả thi.
- **Xử lý dữ liệu lệch khi rollback sau giai đoạn switch-read**: nếu đã lỡ sang bước 4 (code mới chỉ ghi cột mới `new_name` mà ngừng ghi `old_name`) rồi mới phải rollback về code cũ đọc `old_name`, các write trong khoảng thời gian chạy code mới sẽ bị thiếu ở `old_name` → đây là lý do Senior luôn **duy trì dual-write thêm một giai đoạn ổn định** trước khi tắt ghi cột cũ, để rollback trong cửa sổ đó không bị mất bất kỳ thay đổi nào.
- **Quy tắc Roll-Forward cho sửa schema**: sau khi code đã rollback ổn định, nếu cần chỉnh sửa schema (ví dụ sửa kiểu cột mới thêm), luôn viết một **forward migration mới** được test kỹ trên staging với bản sao dữ liệu production thay vì sửa lịch sử migration cũ.

**Answer (EN):**
- **Roll back application code, not the schema**: because Expand-and-Contract keeps every intermediate schema state backward-compatible (legacy columns remain intact and populated), recovering from a buggy release only requires **redeploying the previous app version** while newly added columns and backfilled data sit harmlessly untouched.
- **Why destructive `down()` migrations are dangerous in production**: running `DROP COLUMN` under incident pressure risks taking an `ACCESS EXCLUSIVE` lock and **permanently destroying** data written during the rollout, blocking post-mortem analysis and clean retries.
- **Avoiding data loss during read-cutover rollbacks**: if you switch writes exclusively to `new_name` too early and then have to roll back to old code reading `old_name`, writes made during the rollout go missing—always keep **dual-writes active through a safe soak window** after switching reads before stopping writes to the old column.
- **Prefer roll-forward fixes**: once the app rollback stabilizes traffic, address schema mistakes via a new, tested **forward migration** rather than mutating or reverting applied migration history.

#### fu-2
**VI:** Tại sao một lệnh `ALTER TABLE` tưởng như chỉ sửa metadata tức thời trong PostgreSQL vẫn có thể gây sập toàn bộ production do **Lock Queueing**?
**EN:** Why can even a fast metadata-only `ALTER TABLE` in PostgreSQL cause a complete production outage due to **Lock Queueing**?

**Trả lời:**
- **Cơ chế Lock Queueing nguy hiểm của PostgreSQL**: dù `ALTER TABLE ADD COLUMN` chỉ mất 1ms để chạy, nó vẫn cần xin **`ACCESS EXCLUSIVE` lock** (xung đột với mọi lock khác, kể cả `SELECT`). Nếu lúc đó đang có 1 query báo cáo hoặc `autovacuum` chạy 60 giây giữ `ACCESS SHARE` lock trên bảng, lệnh `ALTER` sẽ phải đứng xếp hàng chờ 60 giây đó.
- **Hiệu ứng chặn dây chuyền toàn bộ traffic phía sau**: trong suốt 60 giây lệnh `ALTER` đang đứng chờ, PostgreSQL đảm bảo công bằng bằng cách bắt **TẤT CẢ các lệnh `SELECT`, `INSERT`, `UPDATE` mới đến sau `ALTER` phải xếp hàng đứng sau nó** — kết quả là toàn bộ ứng dụng bị đóng băng, cạn kiệt connection pool và sập production chỉ vì 1 lệnh `ALTER` chưa hề bắt đầu chạy!
- **Biện pháp bắt buộc — `SET lock_timeout` + vòng lặp retry**: luôn đặt **`SET lock_timeout = '2s'`** (hoặc `1s`–`3s`) ngay trước mọi lệnh DDL trên production; nếu không xin được lock trong 2 giây, lệnh `ALTER` tự abort và giải phóng hàng đợi ngay để traffic tiếp tục lưu thông, rồi script migration tự nghỉ vài giây và thử lại (retry loop).
- **Phối hợp thêm ở vận hành**: kiểm tra `pg_stat_activity` để tránh chạy DDL đúng lúc có batch/report query dài, đặt thêm `statement_timeout` hợp lý, và dùng các công cụ lint migration tự động (như **`squawk`** hoặc `strong_migrations`) trong CI để chặn PR thiếu `lock_timeout` hoặc chứa DDL nguy hiểm.

**Answer (EN):**
- **How PostgreSQL Lock Queueing strikes**: even a 1-millisecond metadata-only `ALTER TABLE` requires an **`ACCESS EXCLUSIVE` lock** (conflicting with every lock, including plain `SELECT`). If a 60-second reporting query or long transaction holds an `ACCESS SHARE` lock on the table, the `ALTER` enters the lock wait queue for 60 seconds.
- **Total traffic freeze behind the waiter**: to prevent DDL starvation, PostgreSQL forces **every subsequent `SELECT`, `INSERT`, and `UPDATE`** arriving behind the waiting `ALTER` to queue up behind it—freezing the entire table, exhausting app connection pools, and triggering an outage before the `ALTER` even runs.
- **Mandatory defense — `SET lock_timeout` with retries**: always set a tight **`SET lock_timeout = '2s'`** before production DDL; if the lock is not acquired within 2 seconds, the `ALTER` aborts immediately so normal queries flow unhindered, and the migration runner backs off and retries until it slips cleanly into a quiet slot.
- **Operational safeguards**: inspect `pg_stat_activity` for long-running queries before major DDL, avoid running migrations alongside heavy reports, and enforce automated migration linters (e.g., **`squawk`** or `strong_migrations`) in CI.

#### fu-3
**VI:** Làm sao thêm constraint `NOT NULL` (hoặc `CHECK`) trên bảng PostgreSQL hàng trăm triệu dòng mà không khóa bảng lâu lúc kiểm tra dữ liệu?
**EN:** How do you add a `NOT NULL` (or `CHECK`) constraint to a multi-hundred-million-row PostgreSQL table without holding a long blocking table lock?

**Trả lời:**
- **Vấn đề của `ALTER TABLE ... SET NOT NULL` truyền thống**: dù bạn đã backfill 100% row không còn `NULL`, lệnh `SET NOT NULL` trực tiếp vẫn phải quét toàn bộ bảng trong khi giữ **`ACCESS EXCLUSIVE` lock** để chứng minh không có dòng nào bị `NULL` — trên bảng 200GB bước quét này có thể chặn mọi read/write hàng chục phút!
- **Kỹ thuật 2 bước với `NOT VALID` (PostgreSQL 12+)**: (1) chạy `ALTER TABLE orders ADD CONSTRAINT orders_status_not_null CHECK (status IS NOT NULL) NOT VALID` — chỉ giữ `ACCESS EXCLUSIVE` vài mili-giây vì `NOT VALID` **không quét dữ liệu cũ** nhưng lập tức bắt buộc mọi `INSERT`/`UPDATE` mới không được ghi `NULL`.
- **Bước 2 — `VALIDATE CONSTRAINT` không chặn reads/writes**: chạy `ALTER TABLE orders VALIDATE CONSTRAINT orders_status_not_null` — thao tác này quét toàn bảng nhưng chỉ cần **`SHARE UPDATE EXCLUSIVE` lock**, cho phép mọi câu lệnh `SELECT`, `INSERT`, `UPDATE`, `DELETE` thông thường tiếp tục chạy bình thường không downtime.
- **Bước 3 (tùy chọn) — nâng lên `SET NOT NULL` tức thời**: từ PostgreSQL 12+, khi đã tồn tại một `CHECK (col IS NOT NULL)` đã được validate, chạy `ALTER TABLE orders ALTER COLUMN status SET NOT NULL` sẽ **bỏ qua hoàn toàn bước quét bảng** (instant metadata update), sau đó có thể drop `CHECK` constraint tạm đi (vẫn nhớ kèm `lock_timeout` cho các bước DDL ngắn này).

**Answer (EN):**
- **The trap in plain `SET NOT NULL`**: even after backfilling 100% of rows, running `ALTER TABLE ... ALTER COLUMN col SET NOT NULL` directly performs a full table scan while holding an **`ACCESS EXCLUSIVE` lock**—blocking all reads and writes for minutes on multi-hundred-GB tables.
- **Step 1 — Add a `NOT VALID` check constraint**: execute `ALTER TABLE orders ADD CONSTRAINT orders_status_nn CHECK (status IS NOT NULL) NOT VALID` (with `lock_timeout` set). Because `NOT VALID` skips scanning historical rows, the `ACCESS EXCLUSIVE` lock lasts milliseconds while immediately enforcing non-nullness on all new writes.
- **Step 2 — Validate online without blocking traffic**: run `ALTER TABLE orders VALIDATE CONSTRAINT orders_status_nn`. Validation scans the table under a **`SHARE UPDATE EXCLUSIVE` lock**, allowing concurrent `SELECT`, `INSERT`, `UPDATE`, and `DELETE` traffic to proceed uninterrupted.
- **Step 3 (optional) — Instant `SET NOT NULL` on PG 12+**: once the check constraint is validated, PostgreSQL 12+ recognizes it and makes `ALTER TABLE orders ALTER COLUMN status SET NOT NULL` a fast metadata-only operation without rescanning the table, after which you can drop the redundant check constraint.

#### fu-4
**VI:** `CREATE INDEX CONCURRENTLY` trong PostgreSQL hoạt động thế nào, và những edge case vận hành nào (như `INVALID` index) bạn cần biết?
**EN:** How does `CREATE INDEX CONCURRENTLY` work in PostgreSQL, and what operational edge cases (like `INVALID` indexes) must you watch out for?

**Trả lời:**
- **Tại sao cần `CONCURRENTLY`**: `CREATE INDEX` thường giữ `SHARE` lock làm **chặn toàn bộ `INSERT`/`UPDATE`/`DELETE`** suốt thời gian xây index; `CREATE INDEX CONCURRENTLY` chỉ dùng `SHARE UPDATE EXCLUSIVE` lock nên không chặn reads hay writes bình thường, đổi lại phải thực hiện **2 lượt quét bảng** (lượt 1 dựng index theo snapshot đầu, lượt 2 cập nhật các thay đổi phát sinh trong lúc dựng) nên chạy lâu hơn và tốn CPU/I/O hơn.
- **Không thể chạy bên trong transaction block**: PostgreSQL cấm chạy `CREATE INDEX CONCURRENTLY` trong `BEGIN ... COMMIT` — với các migration tool mặc định bọc mỗi file migration trong 1 transaction (Flyway, Knex, Prisma, Rails), bạn phải tắt chế độ transaction cho file migration đó (ví dụ `disable_ddl_transaction!` trong Rails hoặc directive riêng của tool).
- **Edge case nguy hiểm — Index bị `INVALID`**: nếu `CREATE INDEX CONCURRENTLY` bị lỗi giữa chừng (ví dụ vi phạm `UNIQUE`, deadlock, hoặc timeout/cancel), PostgreSQL **không xóa sạch** mà để lại một index ở trạng thái **`INVALID`** — query planner không bao giờ dùng nó cho reads, nhưng mọi lệnh **writes vẫn phải tốn công cập nhật nó** và nó tiếp tục chiếm dung lượng đĩa!
- **Cách kiểm tra và xử lý**: sau khi chạy xong (hoặc khi migration fail), luôn kiểm tra `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid`; nếu thấy index `INVALID`, xóa online bằng **`DROP INDEX CONCURRENTLY`** (hoặc `REINDEX INDEX CONCURRENTLY` từ PG 12+) rồi tạo lại sau khi xử lý nguyên nhân gốc.

**Answer (EN):**
- **How it avoids write locks**: plain `CREATE INDEX` takes a `SHARE` lock that blocks all `INSERT`/`UPDATE`/`DELETE` traffic until completion; `CREATE INDEX CONCURRENTLY` uses `SHARE UPDATE EXCLUSIVE` so normal reads and writes continue, at the cost of **two full table scans** (initial build plus catching up concurrent writes), longer wall-clock time, and higher total I/O.
- **Cannot run inside a transaction block**: PostgreSQL rejects `CREATE INDEX CONCURRENTLY` inside `BEGIN ... COMMIT`, so you must opt out of automatic transaction wrapping in migration runners (e.g., `disable_ddl_transaction!` in Rails or equivalent flags in Flyway/Knex/Prisma).
- **The `INVALID` index hazard**: if a concurrent build fails mid-flight (unique-key violation, deadlock, or cancellation), PostgreSQL leaves behind an **`INVALID` index**—the planner completely ignores it for reads, yet every subsequent write still pays the overhead of maintaining it!
- **Detection and recovery**: audit `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid` after failures; remove broken indexes cleanly with **`DROP INDEX CONCURRENTLY`** (or repair via `REINDEX INDEX CONCURRENTLY` on PG 12+) before retrying.
