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
  const name = input.name.trim();
  if (!name || name.length > 50) {
    throw new Error('Tên ví phải có từ 1 đến 50 ký tự.');
  }
  if (!Number.isSafeInteger(input.balance) || input.balance < 0) {
    throw new Error('Số dư ban đầu phải là số nguyên VND không âm.');
  }

  const now = Date.now();
  const id = generateId('acc');

  await db.execute(
    `INSERT INTO accounts (id, name, nameLower, balance, icon, color, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      name,
      name.toLowerCase(),
      input.balance,
      input.icon,
      input.color,
      input.note ?? null,
      now,
      now,
    ],
  );
}

// Always update nameLower with a renamed account so Unicode case folding matches the
// active-account unique index.
export async function updateAccount(
  id: string,
  input: UpdateAccountInput,
): Promise<void> {
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name || name.length > 50) {
      throw new Error('Tên ví phải có từ 1 đến 50 ký tự.');
    }
    input = { ...input, name };
  }

  const accountResult = await db.execute(
    'SELECT isSystem FROM accounts WHERE id = ?',
    [id],
  );
  const account = (accountResult.rows as unknown as { isSystem: number }[])[0];
  if (!account) throw new Error('Không tìm thấy ví.');
  if (account.isSystem === 1 && input.name !== undefined) {
    throw new Error('Không thể đổi tên ví Tiền mặt mặc định.');
  }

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

export async function deleteAccount(id: string): Promise<DeleteAccountResult> {
  let outcome: DeleteAccountResult = 'deleted';
  await db.transaction(async tx => {
    const result = await tx.execute(
      'SELECT isSystem FROM accounts WHERE id = ?',
      [id],
    );
    const account = (result.rows as unknown as { isSystem: number }[])[0];
    if (!account) return;
    if (account.isSystem === 1) {
      throw new Error('Không thể xoá ví Tiền mặt mặc định.');
    }

    const references = await tx.execute(
      'SELECT COUNT(*) AS count FROM transactions WHERE accountId = ?',
      [id],
    );
    const count = (references.rows as unknown as { count: number }[])[0].count;
    if (count > 0) {
      await tx.execute(
        'UPDATE accounts SET isArchived = 1, updatedAt = ? WHERE id = ?',
        [Date.now(), id],
      );
      outcome = 'archived';
      return;
    }

    await tx.execute('DELETE FROM accounts WHERE id = ?', [id]);
  });
  return outcome;
}

export async function archiveAccount(id: string): Promise<void> {
  const result = await db.execute(
    'SELECT isSystem FROM accounts WHERE id = ?',
    [id],
  );
  const account = (result.rows as unknown as { isSystem: number }[])[0];
  if (!account) throw new Error('Không tìm thấy ví.');
  if (account.isSystem === 1) {
    throw new Error('Không thể ẩn ví Tiền mặt mặc định.');
  }

  await db.execute(
    'UPDATE accounts SET isArchived = 1, updatedAt = ? WHERE id = ?',
    [Date.now(), id],
  );
}
