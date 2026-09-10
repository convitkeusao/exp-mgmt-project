import { db } from '@shared/lib/db/client';
import { buildUpdateSet, generateId } from '@shared/lib/db/sqlHelpers';
import type { CreatePlanInput, Plan, PlanRow, UpdatePlanInput } from '../types';

function mapRow(row: PlanRow): Plan {
  return {
    id: row.id,
    type: row.type as Plan['type'],
    name: row.name,
    amount: row.amount,
    note: row.note,
    startDate: row.startDate,
    dueDate: row.dueDate,
    status: row.status as Plan['status'],
    hasReminder: row.hasReminder === 1,
    reminderNotificationId: row.reminderNotificationId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// dueDate NULL xếp xuống cuối (không phải lên đầu như mặc định SQLite coi NULL nhỏ nhất) —
// "(dueDate IS NULL)" trả 0/1, sắp ASC nên hàng có dueDate luôn đứng trước hàng không có.
export async function listPlans(): Promise<Plan[]> {
  const result = await db.execute(
    `SELECT * FROM plans
     ORDER BY (dueDate IS NULL) ASC, dueDate ASC, createdAt DESC`,
  );
  return (result.rows as unknown as PlanRow[]).map(mapRow);
}

export async function createPlan(input: CreatePlanInput): Promise<Plan> {
  const now = Date.now();
  const id = generateId('plan');
  const hasReminder = input.hasReminder ?? false;

  await db.execute(
    `INSERT INTO plans (id, type, name, amount, note, startDate, dueDate, status, hasReminder, reminderNotificationId, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
    [
      id,
      input.type,
      input.name,
      input.amount ?? null,
      input.note ?? null,
      input.startDate,
      input.dueDate ?? null,
      hasReminder ? 1 : 0,
      input.reminderNotificationId ?? null,
      now,
      now,
    ],
  );

  return {
    id,
    type: input.type,
    name: input.name,
    amount: input.amount ?? null,
    note: input.note ?? null,
    startDate: input.startDate,
    dueDate: input.dueDate ?? null,
    status: 'active',
    hasReminder,
    reminderNotificationId: input.reminderNotificationId ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updatePlan(
  id: string,
  input: UpdatePlanInput,
): Promise<void> {
  const update = buildUpdateSet(input);
  if (!update) return;

  await db.execute(
    `UPDATE plans SET ${update.setClause}, updatedAt = ? WHERE id = ?`,
    [...update.values, Date.now(), id],
  );
}

export async function deletePlan(id: string): Promise<void> {
  await db.execute('DELETE FROM plans WHERE id = ?', [id]);
}
