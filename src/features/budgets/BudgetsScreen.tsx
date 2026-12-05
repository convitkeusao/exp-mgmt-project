import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { EmptyState } from '@shared/components/EmptyState';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency, parseVndAmountInput } from '@shared/utils/currency';
import {
  endOfMonth,
  formatMonthYear,
  monthKey,
  startOfMonth,
} from '@shared/utils/date';
import { ICON_MAP } from '@shared/constants/palette';
import { listCategories } from '@features/categories/api/categoriesRepository';
import type { Category } from '@features/categories/types';
import {
  deleteBudgetEntry,
  getEffectiveBudgets,
  getSpendingByCategory,
  setBudget,
} from './api/budgetsRepository';
import type { EffectiveBudget } from './types';

type BudgetSummary = {
  category: Category;
  effective: EffectiveBudget;
  spent: number;
};

const today = new Date();

export function BudgetsScreen() {
  const navigation = useNavigation();
  const isDark = useColorScheme() === 'dark';

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [effectiveBudgets, setEffectiveBudgets] = useState<EffectiveBudget[]>(
    [],
  );
  const [spending, setSpending] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [limitText, setLimitText] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currentMonthKey = monthKey(viewYear, viewMonth);

  const selectableCategories = useMemo(
    () => categories.filter(c => !c.isArchived),
    [categories],
  );

  const budgetByCategory = useMemo(
    () => new Map(effectiveBudgets.map(b => [b.categoryId, b])),
    [effectiveBudgets],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map(c => [c.id, c])),
    [categories],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const range = {
        from: startOfMonth(viewYear, viewMonth),
        to: endOfMonth(viewYear, viewMonth),
      };
      const [categoryList, budgets, spendingMap] = await Promise.all([
        listCategories(true),
        getEffectiveBudgets(currentMonthKey),
        getSpendingByCategory(range),
      ]);
      setCategories(categoryList);
      setEffectiveBudgets(budgets);
      setSpending(spendingMap);
    } finally {
      setLoading(false);
    }
  }, [viewYear, viewMonth, currentMonthKey]);

  useEffect(() => {
    load();
  }, [load]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const summaries: BudgetSummary[] = useMemo(() => {
    const list: BudgetSummary[] = [];
    for (const effective of effectiveBudgets) {
      const category = categoryMap.get(effective.categoryId);
      if (!category) continue;
      list.push({
        category,
        effective,
        spent: spending[effective.categoryId] ?? 0,
      });
    }
    return list.sort(
      (a, b) =>
        b.spent / b.effective.limitAmount - a.spent / a.effective.limitAmount,
    );
  }, [effectiveBudgets, categoryMap, spending]);

  const resetForm = () => {
    setSelectedCategoryId(null);
    setLimitText('');
    setNote('');
  };

  const openForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const selectCategoryInForm = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    const existing = budgetByCategory.get(categoryId);
    if (existing) {
      setLimitText(String(existing.limitAmount));
      setNote(existing.note ?? '');
    } else {
      setLimitText('');
      setNote('');
    }
  };

  const handleSubmit = async () => {
    if (!selectedCategoryId) {
      Alert.alert('Chưa chọn nhãn', 'Chọn 1 nhãn để đặt hạn mức.');
      return;
    }
    const limitAmount = parseVndAmountInput(limitText);
    if (limitAmount === null || limitAmount <= 0) {
      Alert.alert(
        'Hạn mức không hợp lệ',
        'Nhập số nguyên VND lớn hơn 0, ví dụ 120.000.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await setBudget({
        categoryId: selectedCategoryId,
        effectiveMonth: currentMonthKey,
        limitAmount,
        note: note.trim() || null,
      });
      closeForm();
      await load();
    } catch (error) {
      console.error('Lỗi lưu hạn mức:', error);
      Alert.alert('Lỗi', 'Không thể lưu hạn mức, thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (summary: BudgetSummary) => {
    const carriedForward = summary.effective.effectiveMonth !== currentMonthKey;
    const sourceYear = Math.floor(summary.effective.effectiveMonth / 100);
    const sourceMonth = summary.effective.effectiveMonth % 100;
    const message = carriedForward
      ? `Hạn mức này được đặt từ ${formatMonthYear(
          sourceYear,
          sourceMonth,
        )} và áp dụng liên tục tới nay. Xoá sẽ bỏ hạn mức này ở TẤT CẢ các tháng liên quan, không chỉ riêng tháng đang xem.`
      : 'Không thể hoàn tác.';

    Alert.alert('Xoá hạn mức?', message, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteBudgetEntry(summary.effective.id);
            await load();
          } catch (error) {
            console.error('Lỗi xoá hạn mức:', error);
            Alert.alert('Lỗi', 'Không thể xoá hạn mức.');
          }
        },
      },
    ]);
  };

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
          <Title>Hạn mức</Title>
        </View>
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          onPress={() => (formOpen ? closeForm() : openForm())}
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

      <View className="mx-4 mt-3 flex-row items-center justify-between rounded-xl border border-neutral-200 px-2 py-2 dark:border-neutral-800">
        <Pressable className="p-2" onPress={goPrevMonth}>
          <ChevronLeft
            size={22}
            strokeWidth={2.5}
            color={isDark ? '#ffffff' : '#000000'}
          />
        </Pressable>
        <Subtitle>{formatMonthYear(viewYear, viewMonth)}</Subtitle>
        <Pressable className="p-2" onPress={goNextMonth}>
          <ChevronRight
            size={22}
            strokeWidth={2.5}
            color={isDark ? '#ffffff' : '#000000'}
          />
        </Pressable>
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>
            Đặt hạn mức cho tháng {viewMonth}/{viewYear}
          </Caption>

          <Caption className="mt-3">Nhãn</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              {selectableCategories.map(category => {
                const Icon = ICON_MAP[category.icon] ?? Circle;
                const selected = selectedCategoryId === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => selectCategoryInForm(category.id)}
                    className={`items-center rounded-full border-2 p-1 ${
                      selected ? 'border-teal-600' : 'border-transparent'
                    }`}
                  >
                    <View
                      className="h-10 w-10 items-center justify-center rounded-full"
                      style={{ backgroundColor: category.color }}
                    >
                      <Icon size={20} strokeWidth={2.5} color="#ffffff" />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
          {selectedCategoryId && (
            <Caption className="mt-1">
              {categoryMap.get(selectedCategoryId)?.name}
            </Caption>
          )}

          <Caption className="mt-3">Hạn mức</Caption>
          <TextInput
            value={limitText}
            onChangeText={setLimitText}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="#a3a3a3"
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">Ghi chú (không bắt buộc)</Caption>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="VD: Giảm chi tiêu ăn ngoài"
            placeholderTextColor="#a3a3a3"
            maxLength={200}
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Pressable
            className="mt-4 items-center rounded-lg bg-teal-600 py-2.5"
            onPress={handleSubmit}
            disabled={submitting || !selectedCategoryId || !limitText.trim()}
          >
            <Body className="font-lato-bold text-white">
              {submitting ? 'Đang lưu...' : 'Lưu hạn mức'}
            </Body>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={summaries}
          keyExtractor={item => item.effective.id}
          contentContainerClassName="gap-3 px-4 py-4"
          ListEmptyComponent={
            <EmptyState
              title="Chưa có hạn mức nào"
              description="Đặt hạn mức chi tiêu cho từng nhãn để theo dõi ngân sách hàng tháng."
            />
          }
          renderItem={({ item }) => {
            const Icon = ICON_MAP[item.category.icon] ?? Circle;
            const percent = Math.min(
              100,
              Math.round((item.spent / item.effective.limitAmount) * 100),
            );
            const overBudget = item.spent > item.effective.limitAmount;
            const carriedForward =
              item.effective.effectiveMonth !== currentMonthKey;

            return (
              <View className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <View className="flex-row items-center">
                  <View
                    className="h-10 w-10 items-center justify-center rounded-full"
                    style={{ backgroundColor: item.category.color }}
                  >
                    <Icon size={20} strokeWidth={2.5} color="#ffffff" />
                  </View>
                  <View className="ml-3 flex-1">
                    <Body className="font-lato-bold">{item.category.name}</Body>
                    <Caption>
                      {formatCurrency(item.spent)} /{' '}
                      {formatCurrency(item.effective.limitAmount)}
                      {carriedForward ? ' · kế thừa từ tháng trước' : ''}
                    </Caption>
                  </View>
                  <Pressable className="p-2" onPress={() => handleDelete(item)}>
                    <Trash2 size={20} strokeWidth={2.5} color="#EF4444" />
                  </Pressable>
                </View>
                <View className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                  <View
                    className={`h-2 rounded-full ${
                      overBudget ? 'bg-red-500' : 'bg-green-600'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
