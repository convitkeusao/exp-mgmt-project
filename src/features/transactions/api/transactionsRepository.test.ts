jest.mock('@shared/lib/db/client', () => ({
  db: {
    execute: jest.fn(),
  },
}));

import { db } from '@shared/lib/db/client';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from './transactionsRepository';

const mockExecute = db.execute as jest.Mock;

describe('transactionsRepository', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  describe('listTransactions', () => {
    it('không truyền range thì load toàn bộ, không có WHERE date', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await listTransactions();

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).not.toContain('WHERE');
      expect(params).toBeUndefined();
    });

    it('truyền range thì filter theo date BETWEEN', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          {
            id: 'txn_1',
            type: 'out',
            amount: 50000,
            categoryId: 'ess_food',
            note: 'Ăn trưa',
            date: 100,
            createdAt: 100,
            sourceRefType: null,
            sourceRefId: null,
          },
        ],
      });

      const result = await listTransactions({ from: 0, to: 1000 });

      expect(result).toEqual([
        {
          id: 'txn_1',
          type: 'out',
          amount: 50000,
          categoryId: 'ess_food',
          note: 'Ăn trưa',
          date: 100,
          createdAt: 100,
          sourceRefType: null,
          sourceRefId: null,
        },
      ]);
      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain('WHERE date >= ? AND date <= ?');
      expect(params).toEqual([0, 1000]);
    });
  });

  describe('createTransaction', () => {
    it('insert với categoryId null và note rỗng nếu không truyền', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await createTransaction({ type: 'in', amount: 200000, date: 500 });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain('INSERT INTO transactions');
      expect(params).toEqual([
        expect.stringMatching(/^txn_/),
        'in',
        200000,
        null,
        '',
        500,
        expect.any(Number),
      ]);
    });
  });

  describe('updateTransaction', () => {
    it('build SET clause động, KHÔNG có updatedAt (bảng không có cột này)', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await updateTransaction('txn_1', { amount: 999 });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toBe('UPDATE transactions SET amount = ? WHERE id = ?');
      expect(params).toEqual([999, 'txn_1']);
    });

    it('không gọi db.execute nếu input rỗng', async () => {
      await updateTransaction('txn_1', {});
      expect(mockExecute).not.toHaveBeenCalled();
    });

    it('cho phép set categoryId về null (bỏ phân loại)', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await updateTransaction('txn_1', { categoryId: null });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toBe('UPDATE transactions SET categoryId = ? WHERE id = ?');
      expect(params).toEqual([null, 'txn_1']);
    });
  });

  describe('deleteTransaction', () => {
    it('xoá theo id', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await deleteTransaction('txn_1');

      expect(mockExecute).toHaveBeenCalledWith(
        'DELETE FROM transactions WHERE id = ?',
        ['txn_1'],
      );
    });
  });
});
