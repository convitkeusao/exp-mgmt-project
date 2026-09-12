import notifee, { AndroidImportance, TriggerType } from '@notifee/react-native';

const REMINDER_CHANNEL_ID = 'plan-reminders';

let channelReady: Promise<void> | null = null;

// Android >=8 bắt buộc phải có channel trước khi hiện notification. createChannel tự
// idempotent (gọi lại với cùng id không tạo trùng), nhưng vẫn cache Promise để tránh gọi
// lại native bridge mỗi lần nhắc nhở.
function ensureChannel(): Promise<void> {
  if (!channelReady) {
    channelReady = notifee
      .requestPermission()
      .then(() =>
        notifee.createChannel({
          id: REMINDER_CHANNEL_ID,
          name: 'Nhắc nhở vay/nợ/tiết kiệm',
          importance: AndroidImportance.HIGH,
        }),
      )
      .then(() => undefined);
  }
  return channelReady;
}

export async function scheduleReminder(plan: {
  id: string;
  name: string;
  dueDate: number;
}): Promise<string> {
  await ensureChannel();

  // dueDate lưu ở dạng "đầu ngày" (00:00) — nhắc lúc 9h sáng ngày đến hạn cho hợp lý hơn
  // là nhắc lúc nửa đêm. Nếu mốc đó đã ở quá khứ (VD tạo kế hoạch với hạn hôm nay sau 9h),
  // lùi về "1 phút nữa" để notifee không báo lỗi lên lịch cho quá khứ.
  const notifyAt = new Date(plan.dueDate);
  notifyAt.setHours(9, 0, 0, 0);
  const timestamp = Math.max(notifyAt.getTime(), Date.now() + 60_000);

  const notificationId = `plan_${plan.id}`;
  await notifee.createTriggerNotification(
    {
      id: notificationId,
      title: 'Đến hạn hôm nay',
      body: plan.name,
      android: {
        channelId: REMINDER_CHANNEL_ID,
        pressAction: { id: 'default' },
      },
    },
    { type: TriggerType.TIMESTAMP, timestamp },
  );

  return notificationId;
}

export async function cancelReminder(
  notificationId: string | null,
): Promise<void> {
  if (!notificationId) return;
  await notifee.cancelNotification(notificationId);
}
