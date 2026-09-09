// op-sqlite chỉ hoạt động qua native module — không tồn tại trong môi trường Jest.
// Mock này cho phép các module import `db` (VD src/shared/lib/db/client.ts) load được
// dưới Jest mà không crash; test nào cần kiểm tra câu SQL thực tế nên tự mock lại
// `execute`/`executeSync` theo nhu cầu riêng (xem accountsRepository.test.ts).
module.exports = {
  open: jest.fn(() => ({
    execute: jest.fn().mockResolvedValue({ rows: [], rowsAffected: 0 }),
    executeSync: jest.fn().mockReturnValue({ rows: [], rowsAffected: 0 }),
    close: jest.fn(),
    closeAsync: jest.fn().mockResolvedValue(undefined),
  })),
};
