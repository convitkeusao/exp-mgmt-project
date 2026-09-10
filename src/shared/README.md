# shared

Code dùng chung giữa nhiều feature, import qua alias `@shared/*`.

- `components/` — UI component tái sử dụng (Typography...), không chứa logic nghiệp vụ riêng của 1 feature.
- `constants/` — hằng số/design token dùng chung nhiều nơi (VD `constants/palette.ts` — icon map + bảng màu dùng chung cho accounts/categories/budgets).
- `hooks/` — custom hook dùng chung (useDebounce, useAppState...).
- `lib/` — cấu hình client cho thư viện ngoài (VD `lib/db/` — client + schema SQLite qua op-sqlite).
- `utils/` — hàm thuần (formatDate, currency...), không phụ thuộc React.

`hooks/` chưa có file nào — tạo khi thực sự cần, không bắt buộc đủ hết các thư mục trên.
