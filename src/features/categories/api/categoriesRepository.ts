import { db } from '@shared/lib/db/client';
import { buildUpdateSet, generateId } from '@shared/lib/db/sqlHelpers';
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

export async function listCategories(
  includeArchived = false,
): Promise<Category[]> {
  const result = await db.execute(
    `SELECT * FROM categories
     ${includeArchived ? '' : 'WHERE isArchived = 0'}
     ORDER BY groupId ASC, isSystem DESC, name ASC`,
  );
  return (result.rows as unknown as CategoryRow[]).map(mapCategoryRow);
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<void> {
  const name = input.name.trim();
  if (!name || name.length > 50) {
    throw new Error('Tên nhãn phải có từ 1 đến 50 ký tự.');
  }

  const groupResult = await db.execute(
    'SELECT id FROM category_groups WHERE id = ? AND isSystem = 0',
    [input.groupId],
  );
  if (groupResult.rows.length === 0) {
    throw new Error('Nhóm nhãn không hợp lệ.');
  }

  const now = Date.now();
  const id = generateId('cat');

  await db.execute(
    `INSERT INTO categories (id, groupId, name, icon, color, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.groupId, name, input.icon, input.color, now, now],
  );
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<void> {
  const normalizedInput = { ...input };
  if (normalizedInput.name !== undefined) {
    normalizedInput.name = normalizedInput.name.trim();
    if (!normalizedInput.name || normalizedInput.name.length > 50) {
      throw new Error('Tên nhãn phải có từ 1 đến 50 ký tự.');
    }
  }

  const update = buildUpdateSet(normalizedInput);
  if (!update) return;

  await db.transaction(async tx => {
    const categoryResult = await tx.execute(
      'SELECT isSystem, isArchived FROM categories WHERE id = ?',
      [id],
    );
    const category = (
      categoryResult.rows as unknown as {
        isSystem: number;
        isArchived: number;
      }[]
    )[0];
    if (!category) throw new Error('Không tìm thấy nhãn.');
    if (category.isSystem === 1) {
      throw new Error('Không thể sửa nhãn hệ thống.');
    }
    if (category.isArchived === 1) {
      throw new Error('Không thể sửa nhãn đã ẩn.');
    }

    if (normalizedInput.groupId !== undefined) {
      const groupResult = await tx.execute(
        'SELECT id FROM category_groups WHERE id = ? AND isSystem = 0',
        [normalizedInput.groupId],
      );
      if (groupResult.rows.length === 0) {
        throw new Error('Nhóm nhãn không hợp lệ.');
      }
    }

    await tx.execute(
      `UPDATE categories SET ${update.setClause}, updatedAt = ? WHERE id = ?`,
      [...update.values, Date.now(), id],
    );
  });
}

export async function deleteCategory(
  id: string,
): Promise<DeleteCategoryResult> {
  let outcome: DeleteCategoryResult = 'deleted';
  await db.transaction(async tx => {
    const categoryResult = await tx.execute(
      'SELECT isSystem FROM categories WHERE id = ?',
      [id],
    );
    const category = (
      categoryResult.rows as unknown as { isSystem: number }[]
    )[0];
    if (!category) return;
    if (category.isSystem === 1) {
      throw new Error('Không thể xoá nhãn hệ thống.');
    }

    const transactionCount = await tx.execute(
      'SELECT COUNT(*) AS count FROM transactions WHERE categoryId = ?',
      [id],
    );
    const budgetCount = await tx.execute(
      'SELECT COUNT(*) AS count FROM budgets WHERE categoryId = ?',
      [id],
    );
    const transactions = (
      transactionCount.rows as unknown as { count: number }[]
    )[0].count;
    const budgets = (budgetCount.rows as unknown as { count: number }[])[0]
      .count;

    if (transactions > 0 || budgets > 0) {
      await tx.execute(
        'UPDATE categories SET isArchived = 1, updatedAt = ? WHERE id = ?',
        [Date.now(), id],
      );
      outcome = 'archived';
      return;
    }

    await tx.execute('DELETE FROM categories WHERE id = ?', [id]);
  });
  return outcome;
}
