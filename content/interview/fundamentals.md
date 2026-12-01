---
title: Nền tảng
slug: fundamentals
kind: interview
order: 1
description: Kiến thức nền - mạng, OS, Git, system design cơ bản
updated: 2026-12-01
---

### fun-001
<!-- meta: level=mid; tags=network,http -->
**VI:** Phân biệt TCP và UDP. Vì sao HTTP dùng TCP còn các ứng dụng streaming/video call thường dùng UDP?
**EN:** Compare TCP and UDP. Why does HTTP use TCP while streaming/video call apps often use UDP?

**Trả lời chi tiết:**
- TCP đảm bảo thứ tự gói tin, retransmit khi mất gói, có handshake 3 bước — đổi lại độ trễ cao hơn.
- UDP không đảm bảo thứ tự hay độ tin cậy, nhưng độ trễ thấp và không có overhead bắt tay.
- HTTP cần toàn vẹn dữ liệu (không được thiếu byte nào của response) nên dùng TCP.
- Video call/streaming chấp nhận mất vài frame để giữ độ trễ thấp (real-time), nên ưu tiên UDP (ví dụ WebRTC).

**Câu hỏi follow-up thường gặp:** HTTP/3 dùng QUIC trên UDP — vậy có mất độ tin cậy so với TCP không? (Không — QUIC tự implement reliability ở layer ứng dụng, nhưng tránh được head-of-line blocking của TCP).

---
