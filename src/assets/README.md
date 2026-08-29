# assets

File tĩnh (ảnh, font...) import qua alias `@assets/*`.

- `images/` — ảnh (png/jpg/webp).
- `fonts/` — 3 font đã link sẵn vào native (Android + iOS) qua [react-native.config.js](../../react-native.config.js):

  - **Poppins** (Regular/Medium/SemiBold/Bold) — dùng cho tiêu đề/phụ đề.
  - **Lato** (Regular/Bold) — dùng cho chữ thường/nội dung.
  - **IBM Plex Mono** (Regular/Medium) — dùng cho code/số liệu.

  Đừng import font trực tiếp — dùng qua component [`Typography`](../shared/components/Typography.tsx) (`Title`, `Subtitle`, `Body`, `Caption`, `Mono`) ở `@shared/components/Typography` để giữ đúng quy ước.

  Thêm font mới: bỏ file `.ttf` vào đây rồi chạy `npx react-native-asset` để tự link vào cả 2 platform.
