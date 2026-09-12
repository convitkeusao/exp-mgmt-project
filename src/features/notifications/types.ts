export type NotificationKind = 'over_budget' | 'plan_overdue' | 'plan_due_soon';

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  title: string;
  description: string;
};
