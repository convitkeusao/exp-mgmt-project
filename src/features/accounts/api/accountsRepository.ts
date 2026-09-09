import { db } from '@shared/lib/db/client';
import type {
  Account,
  AccountRow,
  CreateAccountInput,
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
  const id = `acc_${now}_${Math.random().toString(36).slice(2, 8)}`;

  await db.execute(
    `INSERT INTO accounts (id, name, balance, icon, color, note, createdAt, updatedAt)
     VALUES (?, ?, 0, ?, ?, ?, ?, ?)`,
    [id, input.name, input.icon, input.color, input.note ?? null, now, now],
  );
}

// Chỉ build SET clause với các field thực sự được truyền vào — ví hệ thống (isSystem=1)
// có trigger chặn UPDATE khi câu lệnh đụng tới cột name/icon/color, nên form sửa ví hệ
// thống chỉ được truyền `balance`/`note`, không được kèm 3 cột đó dù giữ nguyên giá trị cũ.
// Lọc bỏ key có giá trị `undefined` (không phải key không tồn tại) để tránh build nhầm
// `SET x = ?` với tham số `undefined`, thứ op-sqlite không chấp nhận.
export async function updateAccount(
  id: string,
  input: UpdateAccountInput,
): Promise<void> {
  const fields = (Object.keys(input) as (keyof UpdateAccountInput)[]).filter(
    field => input[field] !== undefined,
  );
  if (fields.length === 0) return;

  const setClause = fields.map(field => `${field} = ?`).join(', ');
  const values = fields.map(field => input[field] as string | number | null);

  await db.execute(
    `UPDATE accounts SET ${setClause}, updatedAt = ? WHERE id = ?`,
    [...values, Date.now(), id],
  );
}

export async function deleteAccount(id: string): Promise<void> {
  await db.execute('DELETE FROM accounts WHERE id = ?', [id]);
}
