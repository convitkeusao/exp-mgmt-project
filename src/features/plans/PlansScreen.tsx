import {
  ActivityIndicator,
  Pressable,
  SectionList,
  Switch,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Check,
  ChevronLeft,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import type { ManageStackParamList } from '@app/navigation/RootNavigator';
import { EmptyState } from '@shared/components/EmptyState';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import { formatDate } from '@shared/utils/date';
import { usePlansScreen, type PlanFilter } from './usePlansScreen';
import type { Plan, PlanStatus, PlanType } from './types';

const TYPE_LABEL: Record<PlanType, string> = {
  borrow: 'Vay',
  lend: 'Cho vay',
  saving: 'Tiết kiệm',
};

const TYPE_TITLE: Record<PlanType, string> = {
  borrow: 'Khoản vay',
  lend: 'Khoản cho vay',
  saving: 'Mục tiêu tiết kiệm',
};

const STATUS_LABEL: Record<PlanStatus, string> = {
  active: 'Đang hoạt động',
  done: 'Đã xong',
  cancelled: 'Đã huỷ',
};

const FILTERS: { key: PlanFilter; label: string }[] = [
  { key: 'active', label: 'Đang hoạt động' },
  { key: 'done', label: 'Đã xong' },
  { key: 'all', label: 'Tất cả' },
];

// Toàn bộ state/logic đã chuyển qua usePlansScreen.ts — file này chỉ còn nhiệm vụ
// vẽ giao diện dựa trên những gì hook trả về.
type PlansScreenProps = NativeStackScreenProps<
  ManageStackParamList,
  'Plans' | 'Loans' | 'Lending' | 'Savings'
>;

export function PlansScreen({ navigation, route }: PlansScreenProps) {
  const isDark = useColorScheme() === 'dark';
  const planType = route.params?.planType;
  const plansScreen = usePlansScreen(planType);
  const {
    loading,
    filter,
    sections,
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
    setFilter,
    setType,
    setName,
    setAmountText,
    setNote,
    setStartDateText,
    setDueDateText,
    setHasReminder,
    openCreateForm,
    openEditForm,
    closeForm,
    handleSubmit,
    handleMarkDone,
    handleDelete,
  } = plansScreen;

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pt-2">
        <View className="flex-row items-center gap-2">
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full"
            onPress={() => navigation.goBack()}
            hitSlop={8}
          >
            <ChevronLeft
              size={24}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </Pressable>
          <Title>
            {planType ? TYPE_TITLE[planType] : 'Vay / Cho vay / Tiết kiệm'}
          </Title>
        </View>
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          onPress={() => (formOpen ? closeForm() : openCreateForm())}
        >
          {formOpen ? (
            <X
              size={22}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
          ) : (
            <Plus
              size={22}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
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
                ? 'border-teal-600 bg-teal-600'
                : 'border-neutral-300 dark:border-neutral-700'
            }`}
          >
            <Caption className={filter === f.key ? 'text-white' : undefined}>
              {f.label}
            </Caption>
          </Pressable>
        ))}
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>{editingPlan ? 'Sửa' : 'Tạo mới'}</Caption>

          {planType ? null : editingPlan ? (
            <Caption className="mt-2">{TYPE_LABEL[type]}</Caption>
          ) : (
            <View className="mt-2 flex-row gap-2">
              {(['borrow', 'lend', 'saving'] as PlanType[]).map(t => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  className={`flex-1 items-center rounded-lg border py-2 ${
                    type === t
                      ? 'border-teal-600 bg-teal-600'
                      : 'border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <Body className={type === t ? 'text-white' : undefined}>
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
            className="mt-4 items-center rounded-lg bg-teal-600 py-2.5"
            onPress={handleSubmit}
            disabled={submitting || !name.trim()}
          >
            <Body className="font-lato-bold text-white">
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
            <EmptyState
              title="Chưa có khoản nào"
              description="Thêm khoản vay, cho vay hoặc mục tiêu tiết kiệm để bắt đầu theo dõi."
            />
          }
          renderSectionHeader={({ section }) => (
            <Subtitle className="mb-2 mt-4">{section.title}</Subtitle>
          )}
          renderItem={({ item }: { item: Plan }) => {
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
                      <Check size={20} strokeWidth={2.5} color="#22C55E" />
                    </Pressable>
                  )}
                  <Pressable className="p-2" onPress={() => openEditForm(item)}>
                    <Pencil
                      size={20}
                      strokeWidth={2.5}
                      color={isDark ? '#ffffff' : '#000000'}
                    />
                  </Pressable>
                  <Pressable className="p-2" onPress={() => handleDelete(item)}>
                    <Trash2 size={20} strokeWidth={2.5} color="#EF4444" />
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
