# categories (module Nhãn chi tiêu)

CRUD cho bảng `categories` (nhãn) + đọc `category_groups` (5 nhóm cố định, không có CRUD — chỉ để chọn nhóm và hiển thị section header). Vào từ nút icon `Tag` trên header màn Accounts (`Home`).

## Cấu trúc

- `types.ts` — `CategoryGroup`/`CategoryGroupRow`, `Category`/`CategoryRow`, `CreateCategoryInput`, `UpdateCategoryInput`, `DeleteCategoryResult`.
- `api/categoriesRepository.ts` — `listCategoryGroups`, `listCategories`, `createCategory`, `updateCategory`, `deleteCategory`.
- `api/categoriesRepository.test.ts` — test đơn vị, mock `@shared/lib/db/client`.
- `CategoriesScreen.tsx` — `SectionList` nhóm theo `category_groups`, form tạo/sửa dùng chung (chọn nhóm bằng chip ngang, icon/màu lấy từ `@shared/constants/palette`).

## Điểm khác với module `accounts` — đọc kỹ trước khi sửa

**1. Nhãn hệ thống (`isSystem = 1`) bị khoá TOÀN BỘ, không có ngoại lệ như `accounts.balance`**
Trigger `trg_categories_block_update` chặn _mọi_ cột khi `isSystem = 1` (không giới hạn `UPDATE OF name` như `accounts`). Vì vậy `CategoriesScreen` không mở form sửa cho nhãn hệ thống (`openEditForm` return sớm nếu `category.isSystem`), và ẩn hẳn nút Sửa/Xoá trong danh sách — không dựa vào DB báo lỗi vì nó chỉ âm thầm `RAISE(IGNORE)`.

**2. `deleteCategory` không phải lúc nào cũng xoá thật — có thể tự chuyển thành archive**
Khác `accounts` (không bảng nào FK tới, xoá cứng luôn an toàn), `categories.id` được `transactions.categoryId` tham chiếu (FK **không** có `ON DELETE CASCADE`, tức mặc định chặn xoá) và `budgets.categoryId` tham chiếu (**có** `ON DELETE CASCADE`, tự xoá theo). Nên `deleteCategory`:

1. Thử `DELETE` trước — nếu nhãn chưa từng dùng trong `transactions` nào, xoá thành công bình thường, trả về `'deleted'`.
2. Nếu bị chặn bởi lỗi chứa `"FOREIGN KEY constraint failed"` (tức đã có giao dịch dùng nhãn này), tự động chuyển sang `UPDATE isArchived = 1` thay vì xoá, trả về `'archived'` — giữ nguyên tên nhãn để lịch sử giao dịch cũ vẫn đọc được, không mất dữ liệu.

`CategoriesScreen.handleDelete` đọc giá trị trả về này để hiện đúng thông báo ("Đã ẩn nhãn" thay vì coi như xoá thành công im lặng).

**3. Nhóm (`groupId`) không có UI tạo/sửa/xoá** — 5 nhóm luôn cố định từ seed, `listCategoryGroups()` chỉ dùng để hiển thị + làm chip chọn nhóm. Form tạo/sửa nhãn lọc bỏ nhóm `sys` khỏi danh sách chọn (`selectableGroups`), đúng quyết định trước đó ("ẩn `sys` khỏi dropdown").

## Hạn chế đã biết (nhất quán với accounts, cố ý chưa làm)

- Chưa có `UNIQUE(name)` cho `categories` như `accounts` đã có — nhãn trùng tên vẫn tạo được. Có thể thêm sau nếu cần (theo đúng mẫu `idx_accounts_name_unique`, cân nhắc unique theo từng nhóm hay toàn cục).
- Không debounce/optimistic update — mỗi thao tác load lại toàn bộ danh sách.
- Chưa có test tầng UI, chỉ có test tầng repository.
