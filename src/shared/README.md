# shared

Code dùng chung giữa nhiều feature, import qua alias `@shared/*`.

- `components/` — UI component tái sử dụng (Button, Input, Card...), không chứa logic nghiệp vụ riêng của 1 feature.
- `hooks/` — custom hook dùng chung (useDebounce, useAppState...).
- `lib/` — cấu hình client cho thư viện ngoài (api client, storage...).
- `utils/` — hàm thuần (formatDate, currency...), không phụ thuộc React.
