# transactions (module Giao dịch)

Tính năng lõi của app — ghi/sửa/xoá giao dịch thu (`in`) chi (`out`), xem theo từng tháng. Vào từ nút icon `Receipt` trên header màn Accounts (`Home`).

## Cấu trúc

- `types.ts` — `Transaction`/`TransactionRow`, `CreateTransactionInput`, `UpdateTransactionInput`, `DateRange`.
- `api/transactionsRepository.ts` — `listTransactions`, `createTransaction`, `updateTransaction`, `deleteTransaction`.
- `api/transactionsRepository.test.ts` — test đơn vị, mock DB layer.
- `TransactionsScreen.tsx` — điều hướng theo tháng (prev/next), tổng thu/chi/chênh lệch đầu trang, `SectionList` nhóm theo ngày, form ghi/sửa dùng chung.
- Dùng thêm `@shared/utils/date.ts` (mới) — `startOfDay`, `startOfMonth`, `endOfMonth`, `formatDate`, `formatMonthYear`, `parseDateInput`. Có test riêng (`date.test.ts`).

## Quyết định thiết kế đáng chú ý

**1. `listTransactions` luôn nên truyền `range` khi dùng trong màn hình**
Gọi không truyền `range` sẽ load _toàn bộ lịch sử_ — chỉ hợp lý cho nhu cầu đặc biệt (xuất báo cáo tổng), không dùng cho danh sách hiển thị thường ngày vì dữ liệu giao dịch tăng dần theo thời gian, không nhỏ và bounded như `accounts`/`categories`. `TransactionsScreen` luôn tính `{ from: startOfMonth(...), to: endOfMonth(...) }` theo tháng đang xem trước khi gọi, tận dụng `idx_transactions_date` đã có sẵn trong schema.

**2. `updateTransaction` KHÔNG append `updatedAt`**
Khác `accounts`/`categories` — bảng `transactions` không có cột `updatedAt` (chỉ có `createdAt` bất biến + `date` do user tự chỉnh, đã quyết định từ lúc thiết kế schema). Copy nhầm pattern `SET ..., updatedAt = ?` từ 2 module kia vào đây sẽ lỗi "no such column".

**3. Ngày nhập bằng text `DD/MM/YYYY`, không dùng date picker native**
Dự án chưa có `@react-native-community/datetimepicker` (hay thư viện tương đương) trong `package.json` — thêm vào sẽ cần rebuild native (pod install/gradle), không làm trong lần này để tránh phát sinh phụ thuộc mới ngoài phạm vi yêu cầu. Thay vào đó dùng `TextInput` text + nút "Hôm nay" tiện tay, parse/validate qua `parseDateInput` (trả `null` nếu sai định dạng hoặc ngày không tồn tại, VD `31/02`). Nếu sau này muốn UX tốt hơn, đây là điểm nên nâng cấp đầu tiên.

**4. `categoryId` optional — xoá nhãn không làm mất giao dịch**
Form cho chọn "Chưa phân loại" (`categoryId = null`) — khớp với quyết định trước đó khi thiết kế `transactions.categoryId` (nullable, "cho phép khai báo giao dịch, gán nhãn sau"). Card giao dịch hiển thị icon xám mặc định (`Circle`) khi không tìm thấy category tương ứng (nhãn đã bị xoá cứng hoặc `categoryId = null`).

**5. Xoá giao dịch luôn an toàn (hard delete)** — không bảng nào FK tới `transactions.id`, khác `categories` (bị `budgets`/chính nó tham chiếu ngược lại từ `transactions.categoryId`).

## Hạn chế đã biết

- Chưa validate 2 lần bấm nhanh gây tạo trùng giao dịch (không debounce nút Ghi lại) — rủi ro thấp vì có `disabled={submitting}`.
- Chưa xử lý trường hợp xoá 1 giao dịch có `sourceRefType = 'plan'` (sinh ra từ kế hoạch vay/cho vay/tiết kiệm) — vì module `plans` chưa xây, chưa có cách nào tạo giao dịch dạng này để test; cần quay lại xem xét khi làm `plans`.
- Danh sách nhãn trong form là `ScrollView` ngang phẳng (không nhóm theo `category_groups` như `CategoriesScreen`) — chấp nhận được vì mục đích là chọn nhanh lúc ghi chép, không phải quản lý.
- Chưa có test tầng UI.
