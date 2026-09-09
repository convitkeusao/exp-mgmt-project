# budgets (module Hạn mức)

Đặt/xem hạn mức chi tiêu theo tháng cho từng nhãn, so sánh với số đã chi thực tế. Vào từ nút icon `PiggyBank` trên header màn Accounts (`Home`).

## Cấu trúc

- `types.ts` — `Budget`, `EffectiveBudget` (kết quả đã resolve carry-forward), `SetBudgetInput`.
- `api/budgetsRepository.ts` — `getEffectiveBudgets`, `getSpendingByCategory`, `setBudget` (upsert), `deleteBudgetEntry`.
- `api/budgetsRepository.test.ts` — test đơn vị, mock DB layer.
- `BudgetsScreen.tsx` — điều hướng theo tháng, danh sách hạn mức kèm thanh tiến độ (đã chi/hạn mức), form đặt/sửa dùng chung.

## Cơ chế "carry-forward" — đọc kỹ trước khi sửa

`budgets.effectiveMonth` (dạng `YYYYMM`, xem `@shared/utils/date.ts#monthKey`) **không phải 1 dòng cho mỗi tháng**. Đặt hạn mức tháng 1 = 200k, không sửa gì thêm thì tháng 2, 3, 4... vẫn tự động dùng lại 200k đó — chỉ khi user sửa lại mới insert/update 1 dòng mới cho đúng tháng đó.

**`getEffectiveBudgets(targetMonth)`** implement điều này bằng 1 query: với mỗi `categoryId`, lấy dòng có `effectiveMonth` lớn nhất nhưng vẫn `<= targetMonth`. Kết quả trả về (`EffectiveBudget`) giữ nguyên `effectiveMonth` **gốc** của dòng đó — nếu nó khác tháng đang xem (`currentMonthKey`), nghĩa là giá trị này được **kế thừa** từ 1 tháng trước, không phải set riêng cho tháng đang xem. `BudgetsScreen` dùng thông tin này để hiện dòng chữ "kế thừa từ tháng trước" trên mỗi item.

**`setBudget`** dùng `INSERT ... ON CONFLICT (categoryId, effectiveMonth) DO UPDATE` — tự động sửa tại chỗ nếu tháng đang xem đã có 1 dòng, hoặc tạo dòng mới nếu chưa. Đây chính là hành động "sửa hạn mức cho tháng đang xem", không quan tâm giá trị hiển thị hiện tại đến từ đâu.

**`deleteBudgetEntry(id)` xoá đúng 1 dòng gốc, không phải "ẩn khỏi tháng đang xem"** — nếu dòng đó được kế thừa từ tháng trước (`carriedForward = true`), xoá nó sẽ làm mất hạn mức ở **tất cả** các tháng dựa vào nó (không chỉ tháng đang xem), vì không còn dòng nào để carry-forward tới nữa. `BudgetsScreen.handleDelete` hiện cảnh báo rõ ràng trong `Alert.alert` khi gặp trường hợp này — đừng bỏ cảnh báo này nếu sửa code, dễ gây mất dữ liệu ngoài ý muốn của user.

## Các quyết định khác

- **`getSpendingByCategory`** chỉ tính `type = 'out'` — hạn mức chỉ có ý nghĩa với chi tiêu, không tính giao dịch thu (`in`).
- Danh sách chính (`FlatList`) chỉ hiện **category đã có hạn mức** cho tháng đang xem, sắp theo tỉ lệ `spent/limitAmount` giảm dần (nhãn vượt/gần vượt hạn mức lên đầu). Muốn thêm hạn mức cho 1 nhãn mới thì bấm "+", chọn nhãn trong danh sách ngang (đã lọc bỏ nhãn hệ thống `isSystem`, giống `CategoriesScreen`/`TransactionsScreen`).
- Chọn 1 nhãn **đã có** hạn mức trong form "+" sẽ tự đổ sẵn giá trị hiện tại (đọc từ `budgetByCategory` map) — bấm "+" và bấm "Sửa" trên từng dòng thực chất dùng chung 1 form, không tách riêng 2 luồng.

## Sửa kèm trong lần này (không thuộc module `budgets` nhưng phát hiện lúc tái dùng picker)

`TransactionsScreen` trước đó cho chọn cả nhãn hệ thống "Cảnh báo" (`isSystem = 1`) khi ghi giao dịch — sai với quyết định ban đầu ("nhãn hệ thống không cho user dùng"). Đã thêm `selectableCategories` (lọc `!isSystem`) và dùng nó cho picker, trong khi `categoryMap` (tra cứu hiển thị) vẫn giữ toàn bộ để không vỡ nếu 1 giao dịch cũ/tự sinh có lỡ dùng nhãn đó.

## Hạn chế đã biết

- Không có test tầng UI.
- Chưa cảnh báo chủ động khi giao dịch mới khiến tổng chi **vượt** hạn mức ngay lúc ghi giao dịch (ở `TransactionsScreen`) — hiện chỉ thấy được khi mở lại `BudgetsScreen`.
