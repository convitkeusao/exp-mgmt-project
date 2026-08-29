# features

Mỗi tính năng là 1 thư mục con, import qua alias `@features/*`, ví dụ `@features/home`.

Quy ước bên trong 1 feature (tạo khi cần, không bắt buộc đủ hết):

- `*.tsx` hoặc `screens/` — màn hình.
- `components/` — component chỉ dùng riêng trong feature này.
- `hooks/` — hook riêng của feature.
- `api.ts` — hàm gọi API riêng của feature.
