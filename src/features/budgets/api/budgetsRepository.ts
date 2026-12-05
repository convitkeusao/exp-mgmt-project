import { db } from '@shared/lib/db/client';
import { generateId } from '@shared/lib/db/sqlHelpers';
import { isValidVndAmount } from '@shared/utils/currency';
import type { DateRange } from '@features/transactions/types';
import type { EffectiveBudget, SetBudgetInput } from '../types';

function assertMonthKey(monthKey: number): void {
  const year = Math.floor(monthKey / 100);
  const month = monthKey % 100;
  if (!Number.isSafeInteger(monthKey) || year < 1 || month < 1 || month > 12) {
    throw new Error('Tháng áp dụng hạn mức không hợp lệ.');
  }
}

// "Carry-forward": với mỗi categoryId, lấy dòng có effectiveMonth GẦN NHẤT nhưng <= targetMonth.
// Tháng nào user không sửa lại thì tự động dùng giá trị của lần sửa gần nhất trước đó — không
// cần insert 1 dòng cho mọi tháng (xem giải thích đầy đủ ở README module này).
export async function getEffectiveBudgets(
  targetMonth: number,
): Promise<EffectiveBudget[]> {
  assertMonthKey(targetMonth);
  const result = await db.execute(
    `SELECT b.id, b.categoryId, b.effectiveMonth, b.limitAmount, b.note
     FROM budgets b
     INNER JOIN (
       SELECT categoryId, MAX(effectiveMonth) AS maxMonth
       FROM budgets
       WHERE effectiveMonth <= ?
       GROUP BY categoryId
     ) latest ON b.categoryId = latest.categoryId AND b.effectiveMonth = latest.maxMonth`,
    [targetMonth],
  );
  return result.rows as unknown as EffectiveBudget[];
}

// Tổng đã chi (type='out') theo từng categoryId trong 1 khoảng ngày — dùng để so sánh với
// limitAmount ở trên. Trả về map thay vì mảng cho tiện tra cứu O(1) khi render danh sách.
export async function getSpendingByCategory(
  range: DateRange,
): Promise<Record<string, number>> {
  const result = await db.execute(
    `SELECT categoryId, SUM(amount) as total
     FROM transactions
     WHERE type = 'out' AND date >= ? AND date <= ? AND categoryId IS NOT NULL
     GROUP BY categoryId`,
    [range.from, range.to],
  );

  const map: Record<string, number> = {};
  for (const row of result.rows as unknown as {
    categoryId: string;
    total: number;
  }[]) {
    map[row.categoryId] = row.total;
  }
  return map;
}

// Upsert theo đúng UNIQUE(categoryId, effectiveMonth) của schema: tháng đó đã có hạn mức thì
// sửa tại chỗ (giữ nguyên id/createdAt gốc), chưa có thì tạo dòng mới.
export async function setBudget(input: SetBudgetInput): Promise<void> {
  assertMonthKey(input.effectiveMonth);
  if (!isValidVndAmount(input.limitAmount)) {
    throw new Error('Hạn mức phải là số nguyên VND lớn hơn 0.');
  }

  const now = Date.now();
  const id = generateId('bud');

  await db.transaction(async tx => {
    const categoryResult = await tx.execute(
      'SELECT id FROM categories WHERE id = ? AND isArchived = 0',
      [input.categoryId],
    );
    if (categoryResult.rows.length === 0) {
      throw new Error('Không thể đặt hạn mức cho nhãn đã ẩn.');
    }

    await tx.execute(
      `INSERT INTO budgets (id, categoryId, effectiveMonth, limitAmount, note, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (categoryId, effectiveMonth) DO UPDATE SET
         limitAmount = excluded.limitAmount,
         note = excluded.note,
         updatedAt = excluded.updatedAt`,
      [
        id,
        input.categoryId,
        input.effectiveMonth,
        input.limitAmount,
        input.note ?? null,
        now,
        now,
      ],
    );
  });
}

export async function deleteBudgetEntry(id: string): Promise<void> {
  await db.execute('DELETE FROM budgets WHERE id = ?', [id]);
}
