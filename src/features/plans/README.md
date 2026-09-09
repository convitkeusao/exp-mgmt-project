# plans (module Vay / Cho vay / Tiết kiệm)

Gộp 3 loại (`borrow`, `lend`, `saving`) vào 1 bảng `plans` theo đúng quyết định thiết kế ban đầu — chỉ lo nhãn + thông báo, hoàn toàn tách khỏi `transactions` (không có `countsAsTransaction`/`accountId` nào cả). Vào từ nút icon `HandCoins` trên header màn Accounts (`Home`).

## Cấu trúc

- `types.ts` — `Plan`/`PlanRow`, `PlanType`, `PlanStatus`, `CreatePlanInput`, `UpdatePlanInput`.
- `api/plansRepository.ts` — `listPlans`, `createPlan` (trả về `Plan` vừa tạo, không chỉ `void`), `updatePlan`, `deletePlan`.
- `api/plansRepository.test.ts` — test đơn vị, mock DB layer.
- `api/reminderService.ts` — **STUB**, đọc kỹ mục dưới.
- `PlansScreen.tsx` — filter theo trạng thái (Đang hoạt động/Đã xong/Tất cả), `SectionList` nhóm theo loại, form tạo/sửa dùng chung, nút đánh dấu hoàn tất nhanh.

## QUAN TRỌNG: `reminderService.ts` chưa có notification thật

Dự án chưa cài `expo-notifications`, `@notifee/react-native` hay bất kỳ thư viện notification nào. `scheduleReminder`/`cancelReminder` hiện chỉ là **stub** — `scheduleReminder` trả về 1 chuỗi id giả (`stub_<planId>`) và log `console.warn`, không tạo thông báo OS thật; `cancelReminder` không làm gì cả. Mục đích của việc này: để toàn bộ luồng CRUD + ràng buộc DB (`CHECK (hasReminder = 1 OR reminderNotificationId IS NULL)`) hoạt động đúng ngay từ bây giờ, không phải chờ chọn/cài thư viện notification mới build được module. Khi thêm thư viện thật, chỉ cần viết lại nội dung 2 hàm trong `reminderService.ts` — `plansRepository.ts` và `PlansScreen.tsx` không cần đổi gì.

## Quyết định thiết kế đáng chú ý

**1. `type` không sửa được sau khi tạo** — `UpdatePlanInput` cố tình không có field `type`. Đổi "vay" thành "tiết kiệm" cho 1 bản ghi có sẵn không có ý nghĩa nghiệp vụ, bản chất là tạo mới. Form sửa hiện `TYPE_LABEL[type]` dạng chữ tĩnh thay vì 3 nút chọn.

**2. `amount` bắt buộc với `borrow`/`lend`, tuỳ chọn với `saving`** — đúng theo `CHECK (type = 'saving' OR amount IS NOT NULL)` đã có trong schema. `PlansScreen` validate lại ở form trước khi gọi DB để báo lỗi thân thiện, không dựa hoàn toàn vào CHECK.

**3. `hasReminder = true` bắt buộc phải có `dueDate`** — không phải ràng buộc DB (schema chỉ chặn chiều ngược lại: `hasReminder=0` thì `reminderNotificationId` phải NULL), mà là validate ở UI vì bật nhắc nhở mà không có hạn thì chẳng biết nhắc lúc nào.

**4. Tạo mới với `hasReminder=true` cần 2 bước ghi DB** — `createPlan` insert trước (chưa có `reminderNotificationId` vì phải có `id` thật mới lên lịch được), sau đó gọi `scheduleReminder({id, name, dueDate})` rồi `updatePlan(id, { hasReminder: true, reminderNotificationId })` để gắn id thông báo vào. Không vi phạm CHECK ở bước insert vì `CHECK (hasReminder = 1 OR reminderNotificationId IS NULL)` chấp nhận `hasReminder=1` đi kèm `reminderNotificationId=NULL` tạm thời.

**5. Đánh dấu "Đã xong" hoặc xoá đều tự huỷ reminder trước** — `handleMarkDone`/`handleDelete` gọi `cancelReminder(plan.reminderNotificationId)` (nếu có) trước khi đổi `status`/xoá, đúng quy tắc đã thống nhất từ lúc thiết kế schema ("khi status chuyển done/cancelled, nhớ huỷ notification đã lên lịch").

**6. `listPlans` sắp `dueDate` NULL xuống cuối** — dùng idiom `ORDER BY (dueDate IS NULL) ASC, dueDate ASC` vì SQLite mặc định coi `NULL` nhỏ nhất (sẽ lên đầu nếu chỉ `ORDER BY dueDate ASC`), ngược với mong muốn (mục không có hạn nên xếp cuối, không phải ưu tiên xem trước).

## Hạn chế đã biết

- Notification chưa hoạt động thật (xem mục QUAN TRỌNG ở trên) — đây là việc quan trọng nhất cần làm tiếp khi chọn được thư viện.
- Chưa test tầng UI.
- Ngày nhập bằng text `DD/MM/YYYY`, cùng hạn chế với `transactions` (chưa có date picker native).
