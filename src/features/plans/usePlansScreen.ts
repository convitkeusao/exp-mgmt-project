import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { formatDate, parseDateInput } from '@shared/utils/date';
import { parseAmountInput } from '@shared/utils/currency';
import { cancelReminder, scheduleReminder } from './api/reminderService';
import {
  createPlan,
  deletePlan,
  listPlans,
  updatePlan,
} from './api/plansRepository';
import type { Plan, PlanType } from './types';

export type PlanFilter = 'active' | 'done' | 'all';

export type Section = {
  title: string;
  type: PlanType;
  data: Plan[];
};

const TYPE_LABEL: Record<PlanType, string> = {
  borrow: 'Vay',
  lend: 'Cho vay',
  saving: 'Tiết kiệm',
};

// Toàn bộ state + hàm xử lý của màn Vay/Nợ nằm ở đây — PlansScreen.tsx chỉ còn việc
// gọi hook này rồi vẽ JSX từ những gì hook trả về, không tự giữ state hay gọi repository.
export function usePlansScreen(planType?: PlanType) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<PlanFilter>('active');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [type, setType] = useState<PlanType>(planType ?? 'borrow');
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [startDateText, setStartDateText] = useState(formatDate(Date.now()));
  const [dueDateText, setDueDateText] = useState('');
  const [hasReminder, setHasReminder] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPlans(await listPlans());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredPlans = useMemo(() => {
    if (filter === 'all') return plans;
    if (filter === 'active') return plans.filter(p => p.status === 'active');
    return plans.filter(p => p.status === 'done');
  }, [plans, filter]);

  const sections: Section[] = useMemo(() => {
    const types: PlanType[] = planType ? [planType] : ['borrow', 'lend', 'saving'];
    return types
      .map(t => ({
        title: TYPE_LABEL[t],
        type: t,
        data: filteredPlans.filter(p => p.type === t),
      }))
      .filter(section => section.data.length > 0);
  }, [filteredPlans, planType]);

  const resetForm = () => {
    setEditingPlan(null);
    setType(planType ?? 'borrow');
    setName('');
    setAmountText('');
    setNote('');
    setStartDateText(formatDate(Date.now()));
    setDueDateText('');
    setHasReminder(false);
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (plan: Plan) => {
    setEditingPlan(plan);
    setType(plan.type);
    setName(plan.name);
    setAmountText(plan.amount ? String(plan.amount) : '');
    setNote(plan.note ?? '');
    setStartDateText(formatDate(plan.startDate));
    setDueDateText(plan.dueDate ? formatDate(plan.dueDate) : '');
    setHasReminder(plan.hasReminder);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert(
        'Thiếu tên',
        type === 'saving' ? 'Nhập tên mục tiêu.' : 'Nhập tên người liên quan.',
      );
      return;
    }

    let amount: number | null = null;
    if (amountText.trim()) {
      const parsed = parseAmountInput(amountText);
      if (parsed === null || parsed <= 0) {
        Alert.alert('Số tiền không hợp lệ', 'Số tiền phải lớn hơn 0.');
        return;
      }
      amount = parsed;
    } else if (type !== 'saving') {
      Alert.alert('Thiếu số tiền', 'Vay/cho vay bắt buộc phải có số tiền.');
      return;
    }

    const startDate = parseDateInput(startDateText);
    if (startDate === null) {
      Alert.alert(
        'Ngày bắt đầu không hợp lệ',
        'Nhập đúng định dạng DD/MM/YYYY.',
      );
      return;
    }

    let dueDate: number | null = null;
    if (dueDateText.trim()) {
      dueDate = parseDateInput(dueDateText);
      if (dueDate === null) {
        Alert.alert('Hạn không hợp lệ', 'Nhập đúng định dạng DD/MM/YYYY.');
        return;
      }
      if (dueDate < startDate) {
        Alert.alert('Hạn không hợp lệ', 'Hạn phải từ ngày bắt đầu trở đi.');
        return;
      }
    }

    if (hasReminder && dueDate === null) {
      Alert.alert('Cần có hạn', 'Bật nhắc nhở thì phải nhập ngày đến hạn.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingPlan) {
        let reminderNotificationId = editingPlan.reminderNotificationId;
        if (hasReminder) {
          if (editingPlan.reminderNotificationId) {
            await cancelReminder(editingPlan.reminderNotificationId);
          }
          reminderNotificationId = await scheduleReminder({
            id: editingPlan.id,
            name: name.trim(),
            dueDate: dueDate as number,
          });
        } else if (editingPlan.reminderNotificationId) {
          await cancelReminder(editingPlan.reminderNotificationId);
          reminderNotificationId = null;
        }

        await updatePlan(editingPlan.id, {
          name: name.trim(),
          amount,
          note: note.trim() || null,
          startDate,
          dueDate,
          hasReminder,
          reminderNotificationId,
        });
      } else {
        const created = await createPlan({
          type,
          name: name.trim(),
          amount,
          note: note.trim() || null,
          startDate,
          dueDate,
        });
        if (hasReminder && dueDate !== null) {
          const notificationId = await scheduleReminder({
            id: created.id,
            name: created.name,
            dueDate,
          });
          await updatePlan(created.id, {
            hasReminder: true,
            reminderNotificationId: notificationId,
          });
        }
      }
      closeForm();
      await load();
    } catch (error) {
      console.error('Lỗi lưu kế hoạch:', error);
      Alert.alert('Lỗi', 'Không thể lưu, thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkDone = async (plan: Plan) => {
    try {
      if (plan.reminderNotificationId) {
        await cancelReminder(plan.reminderNotificationId);
      }
      await updatePlan(plan.id, {
        status: 'done',
        hasReminder: false,
        reminderNotificationId: null,
      });
      await load();
    } catch (error) {
      console.error('Lỗi cập nhật trạng thái:', error);
      Alert.alert('Lỗi', 'Không thể cập nhật.');
    }
  };

  const handleDelete = (plan: Plan) => {
    Alert.alert('Xoá?', `Xoá "${plan.name}"? Không thể hoàn tác.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            if (plan.reminderNotificationId) {
              await cancelReminder(plan.reminderNotificationId);
            }
            await deletePlan(plan.id);
            await load();
          } catch (error) {
            console.error('Lỗi xoá:', error);
            Alert.alert('Lỗi', 'Không thể xoá.');
          }
        },
      },
    ]);
  };

  return {
    // dữ liệu để render
    loading,
    filter,
    sections,
    // state của form
    formOpen,
    editingPlan,
    type,
    name,
    amountText,
    note,
    startDateText,
    dueDateText,
    hasReminder,
    submitting,
    // setters cho input điều khiển trực tiếp (controlled input)
    setFilter,
    setType,
    setName,
    setAmountText,
    setNote,
    setStartDateText,
    setDueDateText,
    setHasReminder,
    // hành động — Screen chỉ cần gọi, không cần biết cách làm
    openCreateForm,
    openEditForm,
    closeForm,
    handleSubmit,
    handleMarkDone,
    handleDelete,
  };
}
