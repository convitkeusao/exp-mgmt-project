import { db } from '@shared/lib/db/client';
import { buildUpdateSet, generateId } from '@shared/lib/db/sqlHelpers';
import type {
  Account,
  AccountRow,
  CreateAccountInput,
  DeleteAccountResult,
  UpdateAccountInput,
} from '../types';

function mapRow(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    balance: row.balance,
    icon: row.icon,
    color: row.color,
    note: row.note,
    isSystem: row.isSystem === 1,
    isArchived: row.isArchived === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listAccounts(): Promise<Account[]> {
  const result = await db.execute(
    'SELECT * FROM accounts WHERE isArchived = 0 ORDER BY isSystem DESC, createdAt ASC',
  );
  return (result.rows as unknown as AccountRow[]).map(mapRow);
}

export async function createAccount(input: CreateAccountInput): Promise<void> {
  const now = Date.now();
  const id = generateId('acc');

  await db.execute(
    `INSERT INTO accounts (id, name, nameLower, balance, icon, color, note, createdAt, updatedAt)
     VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name,
      input.name.trim().toLowerCase(),
      input.icon,
      input.color,
      input.note ?? null,
      now,
      now,
    ],
  );
}

// Chỉ build SET clause với các field thực sự được truyền vào — ví hệ thống (isSystem=1)
// có trigger chặn UPDATE khi câu lệnh đụng tới cột name/nameLower/icon/color, nên form sửa
// ví hệ thống chỉ được truyền `balance`/`note`, không được kèm 4 cột đó dù giữ nguyên giá trị
// cũ. `name` đổi thì LUÔN phải kèm `nameLower` đi cùng (tính bằng .toLowerCase() của JS —
// xử lý đúng chữ có dấu tiếng Việt, khác COLLATE NOCASE của SQLite chỉ xử lý ASCII) để chỉ
// mục UNIQUE trên nameLower luôn khớp với name thật.
export async function updateAccount(
  id: string,
  input: UpdateAccountInput,
): Promise<void> {
  const payload =
    input.name !== undefined
      ? { ...input, nameLower: input.name.trim().toLowerCase() }
      : input;

  const update = buildUpdateSet(payload);
  if (!update) return;

  await db.execute(
    `UPDATE accounts SET ${update.setClause}, updatedAt = ? WHERE id = ?`,
    [...update.values, Date.now(), id],
  );
}

// Thử xoá cứng trước; nếu ví đã có transactions tham chiếu (FK chặn xoá, không CASCADE —
// mất lịch sử giao dịch là điều không nên xảy ra), chuyển sang archive (isArchived = 1) để
// giữ nguyên ví đó cho lịch sử giao dịch cũ vẫn đọc lại đúng số dư/tên ví.
export async function deleteAccount(id: string): Promise<DeleteAccountResult> {
  try {
    await db.execute('DELETE FROM accounts WHERE id = ?', [id]);
    return 'deleted';
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('FOREIGN KEY constraint failed')) {
      await db.execute(
        'UPDATE accounts SET isArchived = 1, updatedAt = ? WHERE id = ?',
        [Date.now(), id],
      );
      return 'archived';
    }
    throw error;
  }
}

// Trước đây cột isArchived có trong schema (và listAccounts() đã lọc theo nó) nhưng không
// hàm nào từng set nó thành 1 — chỉ có xoá cứng. Thêm archive làm lựa chọn "ẩn, giữ lại dữ
// liệu" cho ví đã dùng nhưng không còn muốn thấy trong danh sách, thay vì buộc phải xoá hẳn.
export async function archiveAccount(id: string): Promise<void> {
  await db.execute(
    'UPDATE accounts SET isArchived = 1, updatedAt = ? WHERE id = ?',
    [Date.now(), id],
  );
}
