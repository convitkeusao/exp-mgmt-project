import { db } from '@shared/lib/db/client';
import type {
  Category,
  CategoryGroup,
  CategoryGroupRow,
  CategoryRow,
  CreateCategoryInput,
  DeleteCategoryResult,
  UpdateCategoryInput,
} from '../types';

function mapGroupRow(row: CategoryGroupRow): CategoryGroup {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sortOrder,
    isSystem: row.isSystem === 1,
  };
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    groupId: row.groupId,
    name: row.name,
    icon: row.icon,
    color: row.color,
    isSystem: row.isSystem === 1,
    isArchived: row.isArchived === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// 5 nhóm cố định (đã seed sẵn trong schema, không có UI tạo/sửa/xoá nhóm) — dùng để
// hiển thị section header và để form tạo/sửa nhãn chọn nhóm.
export async function listCategoryGroups(): Promise<CategoryGroup[]> {
  const result = await db.execute(
    'SELECT * FROM category_groups ORDER BY sortOrder ASC',
  );
  return (result.rows as unknown as CategoryGroupRow[]).map(mapGroupRow);
}

export async function listCategories(): Promise<Category[]> {
  const result = await db.execute(
    'SELECT * FROM categories WHERE isArchived = 0 ORDER BY groupId ASC, isSystem DESC, name ASC',
  );
  return (result.rows as unknown as CategoryRow[]).map(mapCategoryRow);
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<void> {
  const now = Date.now();
  const id = `cat_${now}_${Math.random().toString(36).slice(2, 8)}`;

  await db.execute(
    `INSERT INTO categories (id, groupId, name, icon, color, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.groupId, input.name, input.icon, input.color, now, now],
  );
}

// Nhãn hệ thống (isSystem=1, VD "Cảnh báo") có trigger chặn TOÀN BỘ UPDATE, không phân biệt
// cột nào — khác accounts (chỉ chặn riêng name). Nên UI không được mở form sửa cho nhãn hệ
// thống, gọi hàm này với nhãn đó sẽ bị DB âm thầm bỏ qua (RAISE IGNORE), không báo lỗi.
export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<void> {
  const fields = (Object.keys(input) as (keyof UpdateCategoryInput)[]).filter(
    field => input[field] !== undefined,
  );
  if (fields.length === 0) return;

  const setClause = fields.map(field => `${field} = ?`).join(', ');
  const values = fields.map(field => input[field] as string);

  await db.execute(
    `UPDATE categories SET ${setClause}, updatedAt = ? WHERE id = ?`,
    [...values, Date.now(), id],
  );
}

// Thử xoá cứng trước; nếu nhãn đã có transactions/budgets tham chiếu (FK chặn xoá — budgets
// dùng ON DELETE CASCADE nên không phải nguyên nhân, chỉ transactions mới chặn), chuyển sang
// archive (isArchived = 1) để giữ nguyên tên nhãn cho lịch sử giao dịch cũ đọc lại được.
export async function deleteCategory(
  id: string,
): Promise<DeleteCategoryResult> {
  try {
    await db.execute('DELETE FROM categories WHERE id = ?', [id]);
    return 'deleted';
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('FOREIGN KEY constraint failed')) {
      await db.execute(
        'UPDATE categories SET isArchived = 1, updatedAt = ? WHERE id = ?',
        [Date.now(), id],
      );
      return 'archived';
    }
    throw error;
  }
}
