import { db } from '@shared/lib/db/client';
import { buildUpdateSet, generateId } from '@shared/lib/db/sqlHelpers';
import { isValidVndAmount } from '@shared/utils/currency';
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
    accountId: row.accountId,
    accountName: row.accountName,
    categoryId: row.categoryId,
    note: row.note,
    date: row.date,
    createdAt: row.createdAt,
    sourceRefType: row.sourceRefType as 'plan' | null,
    sourceRefId: row.sourceRefId,
  };
}

type AccountBalanceRow = {
  balance: number;
  isArchived: number;
};

export class InsufficientBalanceError extends Error {
  constructor(
    public readonly available: number,
    public readonly required: number,
  ) {
    super('Số dư ví không đủ cho giao dịch này.');
    this.name = 'InsufficientBalanceError';
  }
}

export class InactiveAccountError extends Error {
  constructor() {
    super('Ví đã bị ẩn. Hãy chọn một ví đang hoạt động.');
    this.name = 'InactiveAccountError';
  }
}

async function applyBalanceDelta(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  accountId: string,
  delta: number,
  now: number,
  requireActive: boolean,
): Promise<void> {
  const result = await tx.execute(
    'SELECT balance, isArchived FROM accounts WHERE id = ?',
    [accountId],
  );
  const account = (result.rows as unknown as AccountBalanceRow[])[0];
  if (!account) throw new Error('Không tìm thấy ví.');
  if (requireActive && account.isArchived === 1) {
    throw new InactiveAccountError();
  }

  const nextBalance = account.balance + delta;
  if (!Number.isSafeInteger(nextBalance)) {
    throw new Error('Số dư ví vượt quá giới hạn số nguyên VND.');
  }
  if (nextBalance < 0) {
    throw new InsufficientBalanceError(account.balance, -delta);
  }

  await tx.execute(
    'UPDATE accounts SET balance = ?, updatedAt = ? WHERE id = ?',
    [nextBalance, now, accountId],
  );
}

// 'in' cộng vào số dư ví, 'out' trừ khỏi số dư ví — dùng chung 1 con số có dấu cho mọi phép
// tính cộng/trừ bên dưới thay vì rẽ nhánh if/else lặp lại ở từng chỗ.
function signedAmount(type: TransactionType, amount: number): number {
  return type === 'in' ? amount : -amount;
}

// Không truyền `range` sẽ load TOÀN BỘ lịch sử — chỉ dùng khi thực sự cần (VD xuất báo cáo),
// màn hình danh sách nên luôn truyền range theo tháng đang xem để tránh load cả nghìn dòng
// mỗi lần mở màn hình.
export async function listTransactions(
  range?: DateRange,
): Promise<Transaction[]> {
  const result = range
    ? await db.execute(
        `SELECT transactions.*, accounts.name AS accountName
         FROM transactions
         LEFT JOIN accounts ON accounts.id = transactions.accountId
         WHERE transactions.date >= ? AND transactions.date <= ?
         ORDER BY transactions.date DESC, transactions.createdAt DESC`,
        [range.from, range.to],
      )
    : await db.execute(
        `SELECT transactions.*, accounts.name AS accountName
         FROM transactions
         LEFT JOIN accounts ON accounts.id = transactions.accountId
         ORDER BY transactions.date DESC, transactions.createdAt DESC`,
      );

  return (result.rows as unknown as TransactionRow[]).map(mapRow);
}

// Ghi giao dịch + cộng/trừ số dư ví PHẢI atomic (cùng thành công hoặc cùng thất bại) — dùng
// db.transaction() của op-sqlite, không tách thành 2 lệnh execute() rời rạc. Nếu số dư ví
// không đủ (ví dụ chi vượt quá số tiền đang có), CHECK (balance >= 0) ở schema tự chặn và
// rollback toàn bộ — không tạo ra giao dịch "mồ côi" không khớp với số dư.
export async function createTransaction(
  input: CreateTransactionInput,
): Promise<void> {
  if (!isValidVndAmount(input.amount)) {
    throw new Error('Số tiền giao dịch phải là số nguyên VND lớn hơn 0.');
  }

  const now = Date.now();
  const id = generateId('txn');
  const delta = signedAmount(input.type, input.amount);

  await db.transaction(async tx => {
    await applyBalanceDelta(tx, input.accountId, delta, now, true);
    await tx.execute(
      `INSERT INTO transactions (id, type, amount, accountId, categoryId, note, date, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.type,
        input.amount,
        input.accountId,
        input.categoryId ?? null,
        input.note ?? '',
        input.date,
        now,
      ],
    );
  });
}

// transactions không có cột updatedAt (chỉ có createdAt bất biến + date do user chỉnh) —
// khác accounts/categories, nên KHÔNG append `updatedAt = ?` vào SET clause của transactions
// (accounts.updatedAt vẫn được set bình thường ở phần chỉnh số dư).
//
// QUAN TRỌNG: nếu ví không đổi, phải gộp "đảo hiệu ứng cũ" + "áp hiệu ứng mới" thành ĐÚNG 1
// câu UPDATE với delta ròng (newDelta - oldDelta), không được tách 2 câu UPDATE riêng — tách
// riêng sẽ có bước trung gian bị âm giả (VD tăng khoản thu từ 100k lên 200k khi số dư đang
// 50k: bước "trừ 100k" ra -50k bị CHECK chặn dù kết quả cuối 150k hoàn toàn hợp lệ). Chỉ khi
// thật sự đổi sang ví KHÁC mới tách 2 câu, vì lúc đó là 2 dòng account độc lập.
export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
): Promise<void> {
  const update = buildUpdateSet(input);
  if (!update) return;

  await db.transaction(async tx => {
    const existingResult = await tx.execute(
      'SELECT * FROM transactions WHERE id = ?',
      [id],
    );
    const existing = (existingResult.rows as unknown as TransactionRow[])[0];
    if (!existing) return;

    const newType = (input.type ?? existing.type) as TransactionType;
    const newAmount = input.amount ?? existing.amount;
    const newAccountId = input.accountId ?? existing.accountId;
    if (!isValidVndAmount(newAmount)) {
      throw new Error('Số tiền giao dịch phải là số nguyên VND lớn hơn 0.');
    }

    const oldDelta = signedAmount(
      existing.type as TransactionType,
      existing.amount,
    );
    const newDelta = signedAmount(newType, newAmount);
    const now = Date.now();

    if (newAccountId === existing.accountId) {
      await applyBalanceDelta(
        tx,
        existing.accountId,
        newDelta - oldDelta,
        now,
        false,
      );
    } else {
      await applyBalanceDelta(tx, existing.accountId, -oldDelta, now, false);
      await applyBalanceDelta(tx, newAccountId, newDelta, now, true);
    }

    await tx.execute(
      `UPDATE transactions SET ${update.setClause} WHERE id = ?`,
      [...update.values, id],
    );
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transaction(async tx => {
    const existingResult = await tx.execute(
      'SELECT * FROM transactions WHERE id = ?',
      [id],
    );
    const existing = (existingResult.rows as unknown as TransactionRow[])[0];
    if (!existing) return;

    const delta = signedAmount(
      existing.type as TransactionType,
      existing.amount,
    );
    const now = Date.now();
    await applyBalanceDelta(tx, existing.accountId, -delta, now, false);
    await tx.execute('DELETE FROM transactions WHERE id = ?', [id]);
  });
}
