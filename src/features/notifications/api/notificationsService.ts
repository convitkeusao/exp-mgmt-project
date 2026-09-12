import notifee, { AndroidImportance } from '@notifee/react-native';
import { listCategories } from '@features/categories/api/categoriesRepository';
import {
  getEffectiveBudgets,
  getSpendingByCategory,
} from '@features/budgets/api/budgetsRepository';
import { listPlans } from '@features/plans/api/plansRepository';
import { formatCurrency } from '@shared/utils/currency';
import {
  endOfMonth,
  formatDate,
  monthKey,
  startOfMonth,
} from '@shared/utils/date';
import type { NotificationItem } from '../types';

const ALERT_CHANNEL_ID = 'budget-alerts';
const SOON_WINDOW_MS = 3 * 24 * 60 * 60 * 1000; // 3 ngày tới coi là "sắp đến hạn"

let channelReady: Promise<void> | null = null;

function ensureAlertChannel(): Promise<void> {
  if (!channelReady) {
    channelReady = notifee
      .requestPermission()
      .then(() =>
        notifee.createChannel({
          id: ALERT_CHANNEL_ID,
          name: 'Cảnh báo ngân sách',
          importance: AndroidImportance.DEFAULT,
        }),
      )
      .then(() => undefined);
  }
  return channelReady;
}

// Gom 3 nguồn "sự kiện cần chú ý" đang có sẵn trong app (không cần bảng DB riêng): nhãn vượt
// hạn mức tháng này, kế hoạch vay/nợ/tiết kiệm quá hạn hoặc sắp đến hạn trong 3 ngày tới.
export async function getNotifications(): Promise<NotificationItem[]> {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const range = {
    from: startOfMonth(year, month),
    to: endOfMonth(year, month),
  };

  const [categories, effectiveBudgets, spending, plans] = await Promise.all([
    listCategories(),
    getEffectiveBudgets(monthKey(year, month)),
    getSpendingByCategory(range),
    listPlans(),
  ]);

  const categoryMap = new Map(categories.map(c => [c.id, c]));
  const items: NotificationItem[] = [];

  for (const b of effectiveBudgets) {
    const spent = spending[b.categoryId] ?? 0;
    if (spent <= b.limitAmount) continue;
    const category = categoryMap.get(b.categoryId);
    items.push({
      id: `budget_${b.categoryId}_${monthKey(year, month)}`,
      kind: 'over_budget',
      title: `${category?.name ?? 'Nhãn'} đã vượt hạn mức`,
      description: `Đã chi ${formatCurrency(spent)} / hạn mức ${formatCurrency(
        b.limitAmount,
      )}`,
    });
  }

  const now = Date.now();
  const soonThreshold = now + SOON_WINDOW_MS;
  for (const plan of plans) {
    if (plan.status !== 'active' || plan.dueDate === null) continue;
    if (plan.dueDate < now) {
      items.push({
        id: `plan_overdue_${plan.id}`,
        kind: 'plan_overdue',
        title: `"${plan.name}" đã quá hạn`,
        description: `Hạn: ${formatDate(plan.dueDate)}`,
      });
    } else if (plan.dueDate <= soonThreshold) {
      items.push({
        id: `plan_due_soon_${plan.id}`,
        kind: 'plan_due_soon',
        title: `"${plan.name}" sắp đến hạn`,
        description: `Hạn: ${formatDate(plan.dueDate)}`,
      });
    }
  }

  return items;
}

// Bắn thông báo thật lên thanh thông báo Android cho các nhãn vượt hạn mức — gọi mỗi khi màn
// Thông báo mở lên. id ổn định theo categoryId+tháng nên notifee tự thay thế thông báo cũ thay
// vì bắn trùng nếu gọi lại nhiều lần trong cùng 1 tháng (không spam).
export async function pushOverBudgetNotifications(
  items: NotificationItem[],
): Promise<void> {
  const overBudgetItems = items.filter(i => i.kind === 'over_budget');
  if (overBudgetItems.length === 0) return;

  await ensureAlertChannel();
  for (const item of overBudgetItems) {
    await notifee.displayNotification({
      id: item.id,
      title: item.title,
      body: item.description,
      android: {
        channelId: ALERT_CHANNEL_ID,
        pressAction: { id: 'default' },
      },
    });
  }
}
