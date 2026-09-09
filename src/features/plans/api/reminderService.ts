// Dự án chưa cài thư viện notification nào (expo-notifications, @notifee/react-native...).
// 2 hàm dưới đây là STUB — không thực sự lên lịch/huỷ thông báo hệ thống, chỉ trả về 1 id giả
// để phần DB (reminderNotificationId) và luồng UI hoạt động đúng ngay từ bây giờ. Khi thêm
// thư viện thật, chỉ cần thay nội dung 2 hàm này, không cần đổi gì ở planningRepository/PlansScreen.
export async function scheduleReminder(plan: {
  id: string;
  name: string;
  dueDate: number;
}): Promise<string> {
  console.warn(
    `[reminderService] Chưa có thư viện notification thật — không lên lịch nhắc thật cho "${plan.name}".`,
  );
  return `stub_${plan.id}`;
}

export async function cancelReminder(
  notificationId: string | null,
): Promise<void> {
  if (!notificationId) return;
  console.warn(
    `[reminderService] Chưa có thư viện notification thật — không huỷ thông báo thật (${notificationId}).`,
  );
}
