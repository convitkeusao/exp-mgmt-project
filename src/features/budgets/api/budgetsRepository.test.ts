jest.mock('@shared/lib/db/client', () => ({
  db: {
    execute: jest.fn(),
  },
}));

import { db } from '@shared/lib/db/client';
import {
  deleteBudgetEntry,
  getEffectiveBudgets,
  getSpendingByCategory,
  setBudget,
} from './budgetsRepository';

const mockExecute = db.execute as jest.Mock;

describe('budgetsRepository', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  describe('getEffectiveBudgets', () => {
    it('query carry-forward theo targetMonth (JOIN MAX effectiveMonth <= target)', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          {
            id: 'bud_1',
            categoryId: 'ess_food',
            effectiveMonth: 202601,
            limitAmount: 200000,
            note: null,
          },
        ],
      });

      const result = await getEffectiveBudgets(202603);

      expect(result).toEqual([
        {
          id: 'bud_1',
          categoryId: 'ess_food',
          effectiveMonth: 202601,
          limitAmount: 200000,
          note: null,
        },
      ]);
      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain('MAX(effectiveMonth) AS maxMonth');
      expect(sql).toContain('WHERE effectiveMonth <= ?');
      expect(params).toEqual([202603]);
    });
  });

  describe('getSpendingByCategory', () => {
    it('map categoryId -> tổng chi, chỉ tính type=out trong range', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          { categoryId: 'ess_food', total: 300000 },
          { categoryId: 'lif_coffee', total: 50000 },
        ],
      });

      const result = await getSpendingByCategory({ from: 0, to: 1000 });

      expect(result).toEqual({ ess_food: 300000, lif_coffee: 50000 });
      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain("type = 'out'");
      expect(sql).toContain('GROUP BY categoryId');
      expect(params).toEqual([0, 1000]);
    });

    it('trả object rỗng nếu không có giao dịch nào', async () => {
      mockExecute.mockResolvedValue({ rows: [] });
      const result = await getSpendingByCategory({ from: 0, to: 1000 });
      expect(result).toEqual({});
    });
  });

  describe('setBudget', () => {
    it('dùng ON CONFLICT upsert theo (categoryId, effectiveMonth)', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await setBudget({
        categoryId: 'ess_food',
        effectiveMonth: 202609,
        limitAmount: 500000,
        note: 'Ăn uống tháng 9',
      });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain(
        'ON CONFLICT (categoryId, effectiveMonth) DO UPDATE',
      );
      expect(params).toEqual([
        expect.stringMatching(/^bud_/),
        'ess_food',
        202609,
        500000,
        'Ăn uống tháng 9',
        expect.any(Number),
        expect.any(Number),
      ]);
    });
  });

  describe('deleteBudgetEntry', () => {
    it('xoá theo id', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await deleteBudgetEntry('bud_1');

      expect(mockExecute).toHaveBeenCalledWith(
        'DELETE FROM budgets WHERE id = ?',
        ['bud_1'],
      );
    });
  });
});
