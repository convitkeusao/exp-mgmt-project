jest.mock('@shared/lib/db/client', () => ({
  db: {
    execute: jest.fn(),
  },
}));

import { db } from '@shared/lib/db/client';
import {
  createPlan,
  deletePlan,
  listPlans,
  updatePlan,
} from './plansRepository';

const mockExecute = db.execute as jest.Mock;

describe('plansRepository', () => {
  beforeEach(() => {
    mockExecute.mockReset();
  });

  describe('listPlans', () => {
    it('map hasReminder 0/1 sang boolean, sắp dueDate null xuống cuối', async () => {
      mockExecute.mockResolvedValue({
        rows: [
          {
            id: 'plan_1',
            type: 'borrow',
            name: 'Anh Nam',
            amount: 5000000,
            note: null,
            startDate: 100,
            dueDate: 200,
            status: 'active',
            hasReminder: 1,
            reminderNotificationId: 'stub_plan_1',
            createdAt: 100,
            updatedAt: 100,
          },
        ],
      });

      const result = await listPlans();

      expect(result).toEqual([
        {
          id: 'plan_1',
          type: 'borrow',
          name: 'Anh Nam',
          amount: 5000000,
          note: null,
          startDate: 100,
          dueDate: 200,
          status: 'active',
          hasReminder: true,
          reminderNotificationId: 'stub_plan_1',
          createdAt: 100,
          updatedAt: 100,
        },
      ]);
      const [sql] = mockExecute.mock.calls[0];
      expect(sql).toContain('(dueDate IS NULL) ASC');
    });
  });

  describe('createPlan', () => {
    it('insert với status mặc định active, hasReminder mặc định false', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      const result = await createPlan({
        type: 'saving',
        name: 'Mua laptop',
        startDate: 500,
      });

      expect(result.status).toBe('active');
      expect(result.hasReminder).toBe(false);
      expect(result.amount).toBeNull();

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toContain(
        "VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
      );
      expect(params).toEqual([
        expect.stringMatching(/^plan_/),
        'saving',
        'Mua laptop',
        null,
        null,
        500,
        null,
        0,
        null,
        expect.any(Number),
        expect.any(Number),
      ]);
    });
  });

  describe('updatePlan', () => {
    it('build SET clause động, chuyển boolean hasReminder sang 0/1', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await updatePlan('plan_1', { hasReminder: true, status: 'done' });

      const [sql, params] = mockExecute.mock.calls[0];
      expect(sql).toBe(
        'UPDATE plans SET hasReminder = ?, status = ?, updatedAt = ? WHERE id = ?',
      );
      expect(params).toEqual([1, 'done', expect.any(Number), 'plan_1']);
    });

    it('không gọi db.execute nếu input rỗng', async () => {
      await updatePlan('plan_1', {});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  describe('deletePlan', () => {
    it('xoá theo id', async () => {
      mockExecute.mockResolvedValue({ rows: [] });

      await deletePlan('plan_1');

      expect(mockExecute).toHaveBeenCalledWith(
        'DELETE FROM plans WHERE id = ?',
        ['plan_1'],
      );
    });
  });
});
