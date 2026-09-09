import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SectionList,
  Switch,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import { formatDate, parseDateInput } from '@shared/utils/date';
import { cancelReminder, scheduleReminder } from './api/reminderService';
import {
  createPlan,
  deletePlan,
  listPlans,
  updatePlan,
} from './api/plansRepository';
import type { Plan, PlanStatus, PlanType } from './types';

type Section = {
  title: string;
  type: PlanType;
  data: Plan[];
};

const TYPE_LABEL: Record<PlanType, string> = {
  borrow: 'Vay',
  lend: 'Cho vay',
  saving: 'Tiết kiệm',
};

const STATUS_LABEL: Record<PlanStatus, string> = {
  active: 'Đang hoạt động',
  done: 'Đã xong',
  cancelled: 'Đã huỷ',
};

const FILTERS: { key: 'active' | 'done' | 'all'; label: string }[] = [
  { key: 'active', label: 'Đang hoạt động' },
  { key: 'done', label: 'Đã xong' },
  { key: 'all', label: 'Tất cả' },
];

export function PlansScreen() {
  const isDark = useColorScheme() === 'dark';
  const toggleIconColor = isDark ? '#000000' : '#ffffff';

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'active' | 'done' | 'all'>('active');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [type, setType] = useState<PlanType>('borrow');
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
    const types: PlanType[] = ['borrow', 'lend', 'saving'];
    return types
      .map(t => ({
        title: TYPE_LABEL[t],
        type: t,
        data: filteredPlans.filter(p => p.type === t),
      }))
      .filter(section => section.data.length > 0);
  }, [filteredPlans]);

  const resetForm = () => {
    setEditingPlan(null);
    setType('borrow');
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
      const digitsOnly = amountText.replace(/[^0-9]/g, '');
      const parsed = digitsOnly === '' ? NaN : Number(digitsOnly);
      if (Number.isNaN(parsed) || parsed <= 0) {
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

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pt-2">
        <Title>Vay / Cho vay / Tiết kiệm</Title>
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full bg-neutral-900 dark:bg-white"
          onPress={() => (formOpen ? closeForm() : openCreateForm())}
        >
          {formOpen ? (
            <X size={20} color={toggleIconColor} />
          ) : (
            <Plus size={20} color={toggleIconColor} />
          )}
        </Pressable>
      </View>

      <View className="mx-4 mt-3 flex-row gap-2">
        {FILTERS.map(f => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1.5 ${
              filter === f.key
                ? 'border-neutral-900 bg-neutral-900 dark:border-white dark:bg-white'
                : 'border-neutral-300 dark:border-neutral-700'
            }`}
          >
            <Caption
              className={
                filter === f.key ? 'text-white dark:text-black' : undefined
              }
            >
              {f.label}
            </Caption>
          </Pressable>
        ))}
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>{editingPlan ? 'Sửa' : 'Tạo mới'}</Caption>

          {editingPlan ? (
            <Caption className="mt-2">{TYPE_LABEL[type]}</Caption>
          ) : (
            <View className="mt-2 flex-row gap-2">
              {(['borrow', 'lend', 'saving'] as PlanType[]).map(t => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  className={`flex-1 items-center rounded-lg border py-2 ${
                    type === t
                      ? 'border-neutral-900 bg-neutral-900 dark:border-white dark:bg-white'
                      : 'border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <Body
                    className={
                      type === t ? 'text-white dark:text-black' : undefined
                    }
                  >
                    {TYPE_LABEL[t]}
                  </Body>
                </Pressable>
              ))}
            </View>
          )}

          <Caption className="mt-3">
            {type === 'saving' ? 'Tên mục tiêu' : 'Tên người liên quan'}
          </Caption>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={type === 'saving' ? 'VD: Mua laptop' : 'VD: Anh Nam'}
            placeholderTextColor="#a3a3a3"
            maxLength={50}
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">
            Số tiền{type === 'saving' ? ' (không bắt buộc)' : ''}
          </Caption>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="#a3a3a3"
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">Ngày bắt đầu</Caption>
          <TextInput
            value={startDateText}
            onChangeText={setStartDateText}
            placeholder="DD/MM/YYYY"
            placeholderTextColor="#a3a3a3"
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">
            {type === 'saving'
              ? 'Ngày dự kiến đạt (không bắt buộc)'
              : 'Hạn trả (không bắt buộc)'}
          </Caption>
          <TextInput
            value={dueDateText}
            onChangeText={setDueDateText}
            placeholder="DD/MM/YYYY"
            placeholderTextColor="#a3a3a3"
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <View className="mt-3 flex-row items-center justify-between">
            <Caption>Nhắc nhở khi đến hạn</Caption>
            <Switch value={hasReminder} onValueChange={setHasReminder} />
          </View>

          <Caption className="mt-3">Ghi chú (không bắt buộc)</Caption>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="VD: Vay đóng học phí"
            placeholderTextColor="#a3a3a3"
            maxLength={200}
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Pressable
            className="mt-4 items-center rounded-lg bg-neutral-900 py-2.5 dark:bg-white"
            onPress={handleSubmit}
            disabled={submitting || !name.trim()}
          >
            <Body className="font-lato-bold text-white dark:text-black">
              {submitting ? 'Đang lưu...' : 'Lưu'}
            </Body>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          contentContainerClassName="px-4 py-4"
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <Caption className="mt-8 text-center">Không có mục nào.</Caption>
          }
          renderSectionHeader={({ section }) => (
            <Subtitle className="mb-2 mt-4">{section.title}</Subtitle>
          )}
          renderItem={({ item }) => {
            const overdue =
              item.status === 'active' &&
              item.dueDate !== null &&
              item.dueDate < Date.now();
            return (
              <View className="mb-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <View className="flex-row items-center">
                  <View className="flex-1">
                    <Body className="font-lato-bold">{item.name}</Body>
                    {item.status !== 'active' && (
                      <Caption>{STATUS_LABEL[item.status]}</Caption>
                    )}
                    {item.dueDate !== null && (
                      <Caption className={overdue ? 'text-red-500' : undefined}>
                        {overdue ? 'Quá hạn: ' : 'Hạn: '}
                        {formatDate(item.dueDate)}
                      </Caption>
                    )}
                    {item.note ? <Caption>{item.note}</Caption> : null}
                  </View>
                  {item.amount !== null && (
                    <Body className="font-lato-bold">
                      {formatCurrency(item.amount)}
                    </Body>
                  )}
                </View>
                <View className="mt-2 flex-row justify-end gap-1">
                  {item.status === 'active' && (
                    <Pressable
                      className="p-2"
                      onPress={() => handleMarkDone(item)}
                    >
                      <Check size={18} color="#22C55E" />
                    </Pressable>
                  )}
                  <Pressable className="p-2" onPress={() => openEditForm(item)}>
                    <Pencil size={18} color={isDark ? '#ffffff' : '#000000'} />
                  </Pressable>
                  <Pressable className="p-2" onPress={() => handleDelete(item)}>
                    <Trash2 size={18} color="#EF4444" />
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
