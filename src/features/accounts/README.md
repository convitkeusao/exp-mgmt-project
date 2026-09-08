# accounts (module Ví)

CRUD tối thiểu cho bảng `accounts` — tạo/sửa/xoá/xem danh sách ví. Không có logic liên kết với `transactions` (cột `accountId` đã bị bỏ khỏi `transactions` từ schema, nên xoá 1 ví không ảnh hưởng gì tới dữ liệu giao dịch).

## Cấu trúc

- `types.ts` — `Account`, `CreateAccountInput`, `UpdateAccountInput`.
- `api/accountsRepository.ts` — 4 hàm thao tác DB: `listAccounts`, `createAccount`, `updateAccount`, `deleteAccount`. Map trực tiếp từ row SQLite (`0`/`1`) sang `boolean` cho `isSystem`/`isArchived`.
- `AccountsScreen.tsx` — 1 màn duy nhất: header + nút mở form (dùng chung cho cả tạo và sửa) + `FlatList` danh sách.

## Review

**Ổn:**

- `updateAccount` build `SET` clause động theo field thực sự được truyền — đúng yêu cầu bắt buộc của trigger `trg_accounts_block_rename` trong schema (`BEFORE UPDATE OF name, icon, color ... WHEN OLD.isSystem = 1`): trigger này chặn cả câu `UPDATE` nếu câu lệnh có đụng tới `name`/`icon`/`color`, dù giá trị mới giữ nguyên như cũ. Vì vậy `AccountsScreen` khi sửa ví hệ thống (`isSystem = true`, ví "Tiền mặt") chỉ gọi `updateAccount(id, { balance })`, không bao giờ gửi kèm `name`/`icon`/`color` — nếu gửi kèm, cả câu update (kể cả phần `balance`) sẽ bị `RAISE(IGNORE)` bỏ qua toàn bộ, âm thầm không báo lỗi.
- Xoá ví (`deleteAccount`) không cần lo dữ liệu mồ côi vì không còn bảng nào FK tới `accounts.id`.
- Validate `balance >= 0` ở form trước khi gọi DB — không dựa hoàn toàn vào `CHECK (balance >= 0)` của schema để báo lỗi thân thiện cho người dùng.

**Icon/màu** giờ lấy từ nguồn chung [`src/shared/constants/palette.ts`](../../shared/constants/palette.ts) (~69 icon, 20 màu) thay vì hard-code riêng trong màn này — cùng 1 map dùng lại được cho categories/plans sau này, tránh mỗi màn tự định nghĩa icon khác nhau rồi lệch nhau. File đó cũng là nơi phát hiện ra `schema.ts` seed 2 icon key (`home`, `alert-triangle`) mà tên component thật trong `lucide-react-native` bản đang cài không phải `Home`/`AlertTriangle` như tưởng (đã bị đổi tên thành `House`/`TriangleAlert`) — map đã xử lý đúng, không phải sửa lại seed data trong DB.

**Hạn chế đã biết (chấp nhận được cho bản chạy được, chưa làm để giữ đơn giản theo yêu cầu):**

- Lỗi DB chỉ hiện qua `Alert.alert` chung chung ("Không thể lưu ví") + `console.error` — không phân biệt loại lỗi cụ thể (VD tên trùng, mất kết nối DB...) vì hiện chưa có ràng buộc `UNIQUE(name)` hay lý do nào khác khiến insert/update thất bại ngoài dữ liệu sai kiểu.
- Không có debounce/optimistic update — mỗi thao tác tạo/sửa/xoá đều `await` xong rồi gọi lại `loadAccounts()` để load lại toàn bộ danh sách từ DB, chấp nhận được vì số lượng ví của 1 người dùng luôn rất nhỏ.
- Chưa có màn hình riêng cho `note` (cột `note` có trong schema nhưng form hiện không hiển thị/sửa được).
- Chưa có test.

**Rủi ro nhỏ cần lưu ý nếu code tiếp:** `id` sinh bằng `acc_${Date.now()}_${Math.random()...}` — đủ dùng cho local single-user app, nhưng không phải UUID chuẩn, không an toàn nếu sau này cần đồng bộ dữ liệu giữa nhiều thiết bị (2 device tạo cùng lúc có xác suất cực nhỏ trùng id).
