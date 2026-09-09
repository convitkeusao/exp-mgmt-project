export type PlanType = 'borrow' | 'lend' | 'saving';
export type PlanStatus = 'active' | 'done' | 'cancelled';

export type Plan = {
  id: string;
  type: PlanType;
  name: string;
  amount: number | null;
  note: string | null;
  startDate: number;
  dueDate: number | null;
  status: PlanStatus;
  hasReminder: boolean;
  reminderNotificationId: string | null;
  createdAt: number;
  updatedAt: number;
};

export type PlanRow = {
  id: string;
  type: string;
  name: string;
  amount: number | null;
  note: string | null;
  startDate: number;
  dueDate: number | null;
  status: string;
  hasReminder: number;
  reminderNotificationId: string | null;
  createdAt: number;
  updatedAt: number;
};

export type CreatePlanInput = {
  type: PlanType;
  name: string;
  amount?: number | null;
  note?: string | null;
  startDate: number;
  dueDate?: number | null;
  hasReminder?: boolean;
  reminderNotificationId?: string | null;
};

// Cố tình KHÔNG cho sửa `type` sau khi tạo — đổi "vay" thành "tiết kiệm" cho 1 bản ghi có
// sẵn không có ý nghĩa nghiệp vụ, thực chất là tạo mới 1 kế hoạch khác.
export type UpdatePlanInput = Partial<{
  name: string;
  amount: number | null;
  note: string | null;
  startDate: number;
  dueDate: number | null;
  status: PlanStatus;
  hasReminder: boolean;
  reminderNotificationId: string | null;
}>;
