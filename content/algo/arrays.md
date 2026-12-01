---
title: Arrays
slug: arrays
kind: algo
order: 1
description: Array, hashmap, two pointers — pattern hay gặp interview
updated: 2026-12-01
---

### lc-0001
<!-- meta: difficulty=easy; pattern=hashmap; leetcode=https://leetcode.com/problems/two-sum/ -->
**Bài:** Two Sum
**Đề bài tóm tắt:** Cho array `nums` và `target`, tìm 2 index `i, j` (khác nhau) sao cho `nums[i] + nums[j] = target`. Giả sử luôn có đúng 1 nghiệm.
**Gợi ý:**
- Brute force: thử mọi cặp — chạy được nhưng O(n²).
- Với mỗi số, cái cần biết là "số bù" (`target - num`) đã từng xuất hiện chưa. Cấu trúc nào cho lookup O(1)?
- Duyệt 1 lần, lưu `value → index` vào map; kiểm tra map *trước khi* set giá trị hiện tại vào.
**Lời giải:**
```ts
function twoSum(nums: number[], target: number): number[] {
  const map = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) return [map.get(complement)!, i];
    map.set(nums[i], i);
  }
  return [];
}
```
**Độ phức tạp:** Time O(n), Space O(n)
**Trade-off & edge case:** Brute force O(n²) không tốn thêm space nhưng chậm với n lớn; hashmap đổi space lấy time — hầu như luôn đáng trong interview. Edge case: nums có giá trị trùng (`[3,3]`, target `6`) vẫn đúng vì ta check map trước khi set giá trị hiện tại, nên không tự match với chính mình.

---

### lc-0121
<!-- meta: difficulty=easy; pattern=array-greedy; leetcode=https://leetcode.com/problems/best-time-to-buy-and-sell-stock/ -->
**Bài:** Best Time to Buy and Sell Stock
**Đề bài tóm tắt:** Array `prices` theo ngày, chỉ mua 1 lần + bán 1 lần sau đó, tìm lợi nhuận tối đa (0 nếu không có lợi nhuận).
**Gợi ý:**
- Brute force: thử mọi cặp mua ngày i / bán ngày j > i — O(n²).
- Đi 1 lần từ trái qua phải; tại mỗi ngày tự hỏi "nếu bán hôm nay, giá mua tốt nhất là giá thấp nhất mình từng thấy trước đó".
- Chỉ cần theo dõi 1 biến `minPrice` khi đi — không cần nhìn lại quá khứ.
**Lời giải:**
```ts
function maxProfit(prices: number[]): number {
  let minPrice = Infinity;
  let best = 0;
  for (const p of prices) {
    minPrice = Math.min(minPrice, p);
    best = Math.max(best, p - minPrice);
  }
  return best;
}
```
**Độ phức tạp:** Time O(n), Space O(1)
**Trade-off & edge case:** Về bản chất đây là 1 dạng DP 1 chiều / Kadane-style (giữ best-state khi quét qua array). Brute force dễ nghĩ nhưng không pass với n lớn; one-pass tối ưu và không khó hơn để code đúng. Edge case: giá giảm liên tục → profit = 0; array rỗng hoặc 1 phần tử → 0.

---

### lc-0015
<!-- meta: difficulty=medium; pattern=two-pointers; leetcode=https://leetcode.com/problems/3sum/ -->
**Bài:** 3Sum
**Đề bài tóm tắt:** Array số nguyên, tìm tất cả bộ 3 phần tử (không trùng lặp bộ) có tổng = 0.
**Gợi ý:**
- Brute force 3 vòng lặp O(n³), lại phải lọc duplicate khá rối.
- Sort array trước. Cố định 1 số ở vị trí `i`, phần còn lại trở thành bài toán "tìm 2 số có tổng = -nums[i]" trên array đã sort.
- 2Sum trên array đã sort giải được bằng two pointers O(n). Sort cũng giúp bỏ qua duplicate dễ dàng (so sánh với phần tử liền trước).
**Lời giải:**
```ts
function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const result: number[][] = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let left = i + 1;
    let right = nums.length - 1;
    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];
      if (sum === 0) {
        result.push([nums[i], nums[left], nums[right]]);
        left++;
        right--;
        while (left < right && nums[left] === nums[left - 1]) left++;
        while (left < right && nums[right] === nums[right + 1]) right--;
      } else if (sum < 0) {
        left++;
      } else {
        right--;
      }
    }
  }
  return result;
}
```
**Độ phức tạp:** Time O(n²) (sort O(n log n) + vòng ngoài × two-pointers O(n²)), Space O(log n)–O(n) tuỳ engine sort (chưa tính output)
**Trade-off & edge case:** Có thể dùng HashSet để tìm pair tổng `-nums[i]` thay two-pointers (vẫn O(n²)) nhưng xử lý duplicate phức tạp hơn nhiều so với sort + two-pointer. Edge case: array < 3 phần tử → `[]`; nhiều số 0 (`[0,0,0]`); toàn dương hoặc toàn âm → không có nghiệm.

---
