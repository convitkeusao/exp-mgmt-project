import { db } from '@shared/lib/db/client';
import { buildUpdateSet, generateId } from '@shared/lib/db/sqlHelpers';
import type {
  CreateTransactionInput,
  DateRange,
  Transaction,
  TransactionRow,
  TransactionType,
  UpdateTransactionInput,
} from '../types';

function mapRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type as TransactionType,
    amount: row.amount,
    categoryId: row.categoryId,
    note: row.note,
    date: row.date,
    createdAt: row.createdAt,
    sourceRefType: row.sourceRefType as 'plan' | null,
    sourceRefId: row.sourceRefId,
  };
}

// Không truyền `range` sẽ load TOÀN BỘ lịch sử — chỉ dùng khi thực sự cần (VD xuất báo cáo),
// màn hình danh sách nên luôn truyền range theo tháng đang xem để tránh load cả nghìn dòng
// mỗi lần mở màn hình.
export async function listTransactions(
  range?: DateRange,
): Promise<Transaction[]> {
  const result = range
    ? await db.execute(
        'SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC, createdAt DESC',
        [range.from, range.to],
      )
    : await db.execute(
        'SELECT * FROM transactions ORDER BY date DESC, createdAt DESC',
      );

  return (result.rows as unknown as TransactionRow[]).map(mapRow);
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<void> {
  const now = Date.now();
  const id = generateId('txn');

  await db.execute(
    `INSERT INTO transactions (id, type, amount, categoryId, note, date, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.type,
      input.amount,
      input.categoryId ?? null,
      input.note ?? '',
      input.date,
      now,
    ],
  );
}

// transactions không có cột updatedAt (chỉ có createdAt bất biến + date do user chỉnh) —
// khác accounts/categories, nên KHÔNG append `updatedAt = ?` vào SET clause.
export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
): Promise<void> {
  const update = buildUpdateSet(input);
  if (!update) return;

  await db.execute(`UPDATE transactions SET ${update.setClause} WHERE id = ?`, [
    ...update.values,
    id,
  ]);
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.execute('DELETE FROM transactions WHERE id = ?', [id]);
}
