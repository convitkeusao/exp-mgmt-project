# accounts (module Ví)

CRUD đầy đủ cho bảng `accounts` — tạo/sửa/xoá/xem danh sách ví. Không có logic liên kết với `transactions` (cột `accountId` đã bị bỏ khỏi `transactions` từ schema, nên xoá 1 ví không ảnh hưởng gì tới dữ liệu giao dịch).

## Cấu trúc

- `types.ts` — `Account`, `AccountRow` (shape thô từ SQLite), `CreateAccountInput`, `UpdateAccountInput`.
- `api/accountsRepository.ts` — 4 hàm thao tác DB: `listAccounts`, `createAccount`, `updateAccount`, `deleteAccount`. Map trực tiếp từ row SQLite (`0`/`1`) sang `boolean` cho `isSystem`/`isArchived`.
- `api/accountsRepository.test.ts` — test đơn vị cho cả 4 hàm, mock `@shared/lib/db/client` (không đụng SQLite thật).
- `AccountsScreen.tsx` — 1 màn duy nhất: header + nút mở form (dùng chung cho cả tạo và sửa) + `FlatList` danh sách.

## Review

**Ổn:**

- `updateAccount` build `SET` clause động theo field thực sự được truyền — đúng yêu cầu bắt buộc của trigger `trg_accounts_block_rename` trong schema (`BEFORE UPDATE OF name, icon, color ... WHEN OLD.isSystem = 1`): trigger này chặn cả câu `UPDATE` nếu câu lệnh có đụng tới `name`/`icon`/`color`, dù giá trị mới giữ nguyên như cũ. Vì vậy `AccountsScreen` khi sửa ví hệ thống (`isSystem = true`, ví "Tiền mặt") chỉ gọi `updateAccount(id, { balance, note })`, không bao giờ gửi kèm `name`/`icon`/`color` — nếu gửi kèm, cả câu update (kể cả phần `balance`) sẽ bị `RAISE(IGNORE)` bỏ qua toàn bộ, âm thầm không báo lỗi.
- `updateAccount` cũng lọc bỏ key có giá trị `undefined` (khác với key không tồn tại) trước khi build `SET` clause — tránh gửi tham số `undefined` xuống op-sqlite.
- Xoá ví (`deleteAccount`) không cần lo dữ liệu mồ côi vì không còn bảng nào FK tới `accounts.id`.
- Validate `balance >= 0` ở form trước khi gọi DB — không dựa hoàn toàn vào `CHECK (balance >= 0)` của schema để báo lỗi thân thiện cho người dùng. Ô nhập số dư cho phép gõ `1.000.000`/`1,000,000` (bỏ ký tự không phải chữ số trước khi parse) thay vì bắt người dùng gõ số trần.
- Tên ví trùng (không phân biệt hoa/thường, chỉ tính trong ví đang hoạt động) bị chặn ở DB bằng unique index (`idx_accounts_name_unique`) và được bắt riêng ở UI (`UNIQUE constraint failed` → thông báo "Tên ví đã tồn tại" thay vì lỗi chung chung). Độ dài tên cũng bị chặn ở cả DB (`CHECK length(trim(name)) BETWEEN 1 AND 50`) lẫn UI (`maxLength={50}`).
- Icon/màu lấy từ nguồn chung [`src/shared/constants/palette.ts`](../../shared/constants/palette.ts) (~69 icon, 20 màu) thay vì hard-code riêng trong màn này — cùng 1 map dùng lại được cho categories/plans sau này.

**Đã hoàn thiện trong lần rà soát gần nhất:**

- Cột `note` giờ có UI riêng (ô nhập nhiều dòng trong form, hiển thị trong danh sách nếu có) — trước đây có ở schema nhưng form không đụng tới.
- Có test đơn vị cho `accountsRepository.ts` (mock DB layer, không cần SQLite thật).
- `jest.config.js` được sửa: thêm `moduleNameMapper` ép `lucide-react-native` resolve về bản CJS — bản ESM (`.mjs`) mà Jest + `@react-native/jest-preset` tự chọn theo export condition `"react-native"` khiến `__tests__/App.test.tsx` **crash khi parse** (`SyntaxError: Unexpected token 'export'`) kể từ khi màn Accounts import icon từ thư viện này. Đã fix, test cũ pass lại.
- Thêm `__mocks__/@op-engineering/op-sqlite.js` — op-sqlite chỉ chạy qua native module, không tồn tại dưới Jest; mock trả về `db` giả (`execute`/`executeSync` no-op) để mọi file import `@shared/lib/db/client` (bất kỳ đâu trong app, không riêng accounts) không crash khi test.

**Hạn chế còn lại (chấp nhận được, chưa cần làm ngay):**

- Không có debounce/optimistic update — mỗi thao tác tạo/sửa/xoá đều `await` xong rồi gọi lại `loadAccounts()` để load lại toàn bộ danh sách từ DB, chấp nhận được vì số lượng ví của 1 người dùng luôn rất nhỏ.
- Test mới chỉ ở tầng repository (mock DB), chưa có test tầng UI (`AccountsScreen.tsx`) — cần mock thêm navigation/Alert/DB nếu làm, effort cao hơn hẳn so với lợi ích ở quy mô hiện tại.

**Rủi ro nhỏ cần lưu ý nếu code tiếp:** `id` sinh bằng `acc_${Date.now()}_${Math.random()...}` — đủ dùng cho local single-user app, nhưng không phải UUID chuẩn, không an toàn nếu sau này cần đồng bộ dữ liệu giữa nhiều thiết bị (2 device tạo cùng lúc có xác suất cực nhỏ trùng id).
