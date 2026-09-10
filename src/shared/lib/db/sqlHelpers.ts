// Tiện ích dùng chung cho mọi repository — tránh lặp id generator + logic build SET clause
// động ở accounts/categories/transactions/budgets/plans.

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

type Scalar = string | number | null;

// Build "field1 = ?, field2 = ?" + mảng giá trị tương ứng từ 1 input object dạng Partial<T>,
// bỏ qua key có giá trị `undefined` (khác key không tồn tại) và tự đổi boolean sang 0/1 (SQLite
// không có kiểu boolean thật). Trả về null nếu không có field nào để update — gọi nơi dùng tự
// kiểm tra và return sớm, tránh chạy 1 câu UPDATE rỗng.
export function buildUpdateSet<T extends Record<string, unknown>>(
  input: T,
): { setClause: string; values: Scalar[] } | null {
  const fields = (Object.keys(input) as (keyof T)[]).filter(
    field => input[field] !== undefined,
  );
  if (fields.length === 0) return null;

  const setClause = fields.map(field => `${String(field)} = ?`).join(', ');
  const values = fields.map(field => {
    const value = input[field];
    if (typeof value === 'boolean') return value ? 1 : 0;
    return value as Scalar;
  });

  return { setClause, values };
}
