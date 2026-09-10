# features

Mỗi tính năng là 1 thư mục con, import qua alias `@features/*`, ví dụ `@features/accounts`.

Quy ước bên trong 1 feature (theo 5 module thật đã có — accounts/categories/transactions/budgets/plans):

- `<Ten>Screen.tsx` — màn hình chính, đặt phẳng ở gốc feature (không dùng thư mục `screens/`).
- `types.ts` — type domain (VD `Account`), type row thô từ SQLite (VD `AccountRow`), input cho create/update.
- `api/<ten>Repository.ts` — hàm thao tác DB (list/create/update/delete...), đi kèm `api/<ten>Repository.test.ts` (mock `@shared/lib/db/client`, không đụng SQLite thật).

Tạo thêm khi cần, không bắt buộc đủ hết:

- `components/` — component chỉ dùng riêng trong feature này.
- `api/<ten>.ts` khác — service phụ không thao tác DB (VD `plans/api/reminderService.ts`).
