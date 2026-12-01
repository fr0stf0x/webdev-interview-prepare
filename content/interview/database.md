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

**Câu hỏi follow-up thường gặp:** "MongoDB có hỗ trợ JOIN không, và nếu không thì xử lý quan hệ giữa collection thế nào?" (Trả lời: MongoDB có `$lookup` trong aggregation pipeline để làm tương tự JOIN, nhưng hiệu năng kém hơn SQL JOIN nhiều khi dữ liệu lớn vì không tối ưu bằng query planner của RDBMS cho join; thực tế MongoDB khuyến khích **denormalize/embed** dữ liệu liên quan trực tiếp vào document khi có thể, chỉ dùng reference + `$lookup` khi dữ liệu được nhiều document khác cùng tham chiếu hoặc quá lớn để embed — xem thêm mục 4.12).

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

**Câu hỏi follow-up thường gặp:** "Trong hệ phân tán (dữ liệu trải nhiều node/service), ACID truyền thống có còn áp dụng được dễ dàng không?" (Trả lời: không — đây chính là lý do Saga pattern và eventual consistency ra đời (xem `backend.md` mục 3.11); distributed transaction kiểu 2-phase commit tồn tại về lý thuyết nhưng cực tốn hiệu năng và giảm availability đáng kể khi scale, nên hệ phân tán thực tế thường chấp nhận đánh đổi 1 phần ACID để lấy availability/throughput, dùng compensating transaction thay cho rollback tự động).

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

**Câu hỏi follow-up thường gặp:** "Composite index (index trên nhiều column) hoạt động thế nào, và tại sao thứ tự column trong index lại quan trọng?" (Trả lời: composite index sắp xếp dữ liệu theo **column đầu tiên trước, rồi column thứ hai trong phạm vi các giá trị bằng nhau của column đầu**, v.v. — giống sort theo nhiều cấp; vì vậy index `(a, b)` dùng hiệu quả được cho query filter theo `a` hoặc `a AND b`, nhưng **không dùng hiệu quả được** cho query chỉ filter theo `b` riêng lẻ — nguyên tắc "leftmost prefix" này quyết định thứ tự column phải đặt đúng theo pattern truy vấn thực tế hay dùng nhất).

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

**Câu hỏi follow-up thường gặp:** "Tại sao MySQL InnoDB ở Repeatable Read vẫn có thể gặp 1 dạng phantom read đặc biệt khi dùng câu lệnh `UPDATE`/`DELETE` theo range (không chỉ `SELECT`)?" (Trả lời: MVCC snapshot chỉ áp dụng tốt cho `SELECT` thuần; với `UPDATE`/`DELETE`, InnoDB phải đọc dữ liệu **mới nhất** (không dùng snapshot cũ) để biết chính xác row nào đang tồn tại cần sửa/xóa — nên dùng thêm **gap lock/next-key lock** để chặn insert mới vào khoảng range đang bị update/delete, nhằm ngăn phantom trong trường hợp này; đây là lý do InnoDB cần kết hợp cả MVCC và locking, không chỉ dựa 1 cơ chế).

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

**Câu hỏi follow-up thường gặp:** "Materialized View khác View thường thế nào, và nhược điểm chính của nó là gì?" (Trả lời: View thường chỉ là 1 câu query được lưu sẵn, mỗi lần truy vấn View là chạy lại query gốc thật — không giúp tăng tốc gì; Materialized View **lưu sẵn kết quả thực tế** xuống disk giống 1 bảng thật, đọc cực nhanh vì không cần tính lại, nhưng dữ liệu trong đó **có thể cũ** (stale) so với bảng gốc tới lần `REFRESH` kế tiếp — cần cân nhắc độ "tươi" dữ liệu chấp nhận được (refresh định kỳ hay refresh theo trigger mỗi lần data gốc đổi) tùy nghiệp vụ).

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

**Câu hỏi follow-up thường gặp:** "Eager loading (JOIN luôn) có phải lúc nào cũng tốt hơn N+1 không, có trường hợp nào JOIN lại tệ hơn?" (Trả lời: không hẳn — nếu quan hệ là **1-to-many với nhiều record con** (ví dụ 1 post có hàng nghìn comment), JOIN trực tiếp sẽ nhân bản dữ liệu post lặp lại cho mỗi comment (Cartesian-like result set), làm response size phình to không cần thiết và tốn băng thông network giữa app và DB hơn hẳn; trường hợp này tách thành 2 query riêng rồi map lại ở application code (giống cách 2) thường hiệu quả hơn 1 JOIN khổng lồ).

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

**Câu hỏi follow-up thường gặp:** "Cache invalidation (xóa cache khi data đổi) có những vấn đề gì hay gặp trong hệ thống nhiều instance?" (Trả lời: nếu có nhiều instance app cùng cache riêng ở local memory, invalidate ở 1 instance **không tự động lan sang instance khác** — cần dùng **shared cache** (Redis chung) thay vì in-memory cache riêng mỗi instance, hoặc dùng **pub/sub** để broadcast lệnh invalidate tới toàn bộ instance khi dùng local cache vì lý do latency; đây chính là 1 trong "2 vấn đề khó nhất của Computer Science" theo câu nói đùa kinh điển — cache invalidation và naming things).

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

**Câu hỏi follow-up thường gặp:** "Redis là single-threaded (cho việc xử lý command), vậy làm sao nó vẫn đạt throughput rất cao?" (Trả lời: vì toàn bộ data nằm trong **memory** (không cần disk I/O chậm cho mỗi command), và các command được thiết kế đủ đơn giản/nhanh để chạy single-thread không bị nghẽn — tránh được hoàn toàn overhead của lock/context-switch giữa nhiều thread; Redis 6+ còn có I/O threading cho việc đọc/viết network packet (không phải xử lý command) để tối ưu thêm phần network, nhưng phần thực thi command logic chính vẫn giữ single-thread để đảm bảo tính atomic đơn giản của mỗi command).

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

**Câu hỏi follow-up thường gặp:** "Consistent Hashing giải quyết vấn đề gì so với hash-mod đơn giản khi resharding?" (Trả lời: với hash-mod đơn giản (`hash(key) % N`), khi N đổi (thêm/bớt node), **gần như toàn bộ** mapping key→node bị thay đổi, phải di chuyển lại hầu hết dữ liệu; Consistent Hashing sắp xếp node trên 1 "vòng" hash, mỗi key thuộc về node gần nhất trên vòng theo 1 chiều — khi thêm/bớt 1 node, chỉ dữ liệu của node **liền kề trên vòng** đó bị ảnh hưởng và cần di chuyển, phần lớn mapping còn lại giữ nguyên, giảm đáng kể chi phí resharding).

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

**Câu hỏi follow-up thường gặp:** "Deadlock trong Pessimistic Locking xảy ra khi nào, và cách phòng tránh phổ biến?" (Trả lời: deadlock xảy ra khi 2 (hoặc nhiều) transaction **lock chéo nhau** theo thứ tự ngược — ví dụ transaction A lock row 1 rồi muốn lock row 2, đồng thời transaction B đã lock row 2 rồi muốn lock row 1 — cả 2 chờ nhau vô hạn; DB thường tự phát hiện (deadlock detection) và **abort 1 trong 2** transaction để giải phóng. Phòng tránh phổ biến: luôn lock các resource theo **cùng 1 thứ tự cố định** trong toàn bộ codebase (ví dụ luôn lock theo ID tăng dần), giảm thời gian giữ lock càng ngắn càng tốt, và tránh lock nhiều resource không cần thiết trong 1 transaction).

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

**Câu hỏi follow-up thường gặp:** "Viết query tìm các customer **chưa từng** đặt order nào — làm sao dùng LEFT JOIN để giải quyết?" (Trả lời: `SELECT c.* FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL` — LEFT JOIN giữ toàn bộ customer, customer không có order sẽ có `o.id` là NULL, filter `WHERE o.id IS NULL` chính là cách lấy đúng nhóm "không match" này — đây là pattern rất phổ biến gọi là "anti-join").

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

**Câu hỏi follow-up thường gặp:** "Nếu chọn sai (embedding dữ liệu lẽ ra nên reference, dữ liệu phình to theo thời gian), có cách nào sửa schema sau này không gây downtime?" (Trả lời: cần **migration dần dần** — thường triển khai qua app code hỗ trợ đọc được **cả 2 format cũ và mới** trong 1 giai đoạn chuyển tiếp (dual-read), chạy background job di chuyển dữ liệu embedded cũ sang collection riêng theo batch nhỏ (tránh lock/tải nặng), sau khi migrate xong toàn bộ mới bỏ code hỗ trợ format cũ — tương tự nguyên tắc zero-downtime migration ở mục 4.15, áp dụng cho NoSQL).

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

**Câu hỏi follow-up thường gặp:** "PgBouncer có các transaction mode khác nhau (session, transaction, statement pooling) — khác biệt và đánh đổi là gì?" (Trả lời: **Session mode** giữ 1 connection DB thật gắn với 1 client connection suốt session — an toàn với mọi feature SQL nhưng không tiết kiệm connection nhiều; **Transaction mode** chỉ giữ connection DB thật trong đúng 1 transaction, trả lại pool ngay sau commit/rollback — tiết kiệm connection tốt hơn nhiều nhưng **không hỗ trợ 1 số feature cần state xuyên transaction** (ví dụ `LISTEN/NOTIFY`, prepared statement session-level, advisory lock cần giữ session); **Statement mode** pooling chặt nhất, chỉ giữ connection đúng 1 statement, hạn chế nhiều nhất về feature hỗ trợ — lựa chọn mode cần cân bằng giữa mức tiết kiệm connection và feature SQL mà ứng dụng thực sự cần dùng).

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

**Câu hỏi follow-up thường gặp:** "Tại sao áp dụng 1 hàm lên cột trong `WHERE` (ví dụ `WHERE YEAR(created_at) = 2026`) lại khiến index trên cột đó không được dùng hiệu quả?" (Trả lời: index được xây dựng dựa trên **giá trị gốc** của cột, không phải giá trị sau khi áp hàm — khi query áp hàm lên cột trước khi so sánh, DB phải tính hàm đó cho **từng row** rồi mới so sánh được, không thể tra index trực tiếp theo giá trị đã biến đổi → buộc phải Seq Scan. Cách fix: viết lại điều kiện theo dạng **range trên giá trị gốc của cột** thay vì áp hàm, ví dụ `WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'` — giữ được khả năng dùng index trên `created_at` trực tiếp).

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

**Câu hỏi follow-up thường gặp:** "Nếu cần rollback giữa lúc đang migration (ví dụ phát hiện bug ở bước 2), làm sao đảm bảo rollback an toàn mà không mất dữ liệu đã backfill?" (Trả lời: chính vì thiết kế migration theo từng bước nhỏ, backward-compatible, rollback **chỉ cần quay lại deploy code của bước trước đó** — vì cột/dữ liệu mới thêm vẫn tồn tại vô hại (không bị code cũ đọc tới), không cần rollback schema change; đây là lý do quan trọng của việc **tách migration schema và deploy code thành nhiều bước độc lập** thay vì gộp tất cả vào 1 lần "big bang" khó rollback).
