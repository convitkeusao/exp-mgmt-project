jest.mock('@shared/lib/db/client', () => ({
  db: {
    execute: jest.fn(),
  },
}));

import { db } from '@shared/lib/db/client';
import {
  createCategory,
  deleteCategory,
  listCategories,
  listCategoryGroups,
  updateCategory,
} from './categoriesRepository';

const mockExecute = db.execute as jest.Mock;

describe('categoriesRepository', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  describe('listCategoryGroups', () => {
    it('map isSystem 0/1 sang boolean, sắp theo sortOrder', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          { id: 'ess', name: 'Nhu cầu thiết yếu', sortOrder: 1, isSystem: 0 },
        ],
      });

      const result = await listCategoryGroups();

      expect(result).toEqual([
        { id: 'ess', name: 'Nhu cầu thiết yếu', sortOrder: 1, isSystem: false },
      ]);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY sortOrder ASC'),
      );
    });
  });

  describe('listCategories', () => {
    it('chỉ lấy nhãn chưa archive, map isSystem/isArchived sang boolean', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          {
            id: 'ess_food',
            groupId: 'ess',
            name: 'Ăn uống',
            icon: 'utensils',
            color: '#F97316',
            isSystem: 1,
            isArchived: 0,
            createdAt: 1,
            updatedAt: 1,
          },
        ],
      });

      const result = await listCategories();

      expect(result).toEqual([
        {
          id: 'ess_food',
          groupId: 'ess',
          name: 'Ăn uống',
          icon: 'utensils',
          color: '#F97316',
          isSystem: true,
          isArchived: false,
          createdAt: 1,
          updatedAt: 1,
        },
      ]);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('WHERE isArchived = 0'),
      );
    });
  });

  describe('createCategory', () => {
    it('insert đúng cột, id có prefix cat_', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await createCategory({
        groupId: 'lif',
        name: 'Xem phim',
        icon: 'clapperboard',
        color: '#EC4899',
      });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain('INSERT INTO categories');
      expect(params).toEqual([
        expect.stringMatching(/^cat_/),
        'lif',
        'Xem phim',
        'clapperboard',
        '#EC4899',
        expect.any(Number),
        expect.any(Number),
      ]);
    });
  });

  describe('updateCategory', () => {
    it('chỉ build SET clause theo field truyền vào', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await updateCategory('cat_1', { name: 'Xem phim rạp' });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toBe(
        'UPDATE categories SET name = ?, updatedAt = ? WHERE id = ?',
      );
      expect(params).toEqual(['Xem phim rạp', expect.any(Number), 'cat_1']);
    });

    it('không gọi db.execute nếu input rỗng', async () => {
      await updateCategory('cat_1', {});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  describe('deleteCategory', () => {
    it('trả về "deleted" khi xoá cứng thành công', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      const result = await deleteCategory('cat_1');

      expect(result).toBe('deleted');
      expect(mockExecute).toHaveBeenCalledWith(
        'DELETE FROM categories WHERE id = ?',
        ['cat_1'],
      );
    });

    it('trả về "archived" và tự UPDATE isArchived khi bị FOREIGN KEY chặn xoá', async () => {
      mockExecute
        .mockRejectedValueOnce(
          new Error('[op-sqlite] FOREIGN KEY constraint failed'),
        )
        .mockResolvedValueOnce({ rows: [] });

      const result = await deleteCategory('cat_1');

      expect(result).toBe('archived');
      expect(mockExecute).toHaveBeenCalledTimes(2);
      const [sql, params] = mockExecute.mock.calls[1];
      expect(sql).toBe(
        'UPDATE categories SET isArchived = 1, updatedAt = ? WHERE id = ?',
      );
      expect(params).toEqual([expect.any(Number), 'cat_1']);
    });

    it('ném lại lỗi nếu không phải do FOREIGN KEY', async () => {
      mockExecute.mockRejectedValueOnce(new Error('disk I/O error'));

      await expect(deleteCategory('cat_1')).rejects.toThrow('disk I/O error');
    });
  });
});
