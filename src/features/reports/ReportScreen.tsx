import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { getEffectiveBudgets } from '@features/budgets/api/budgetsRepository';
import type { Category } from '@features/categories/types';
import { listCategories } from '@features/categories/api/categoriesRepository';
import { listTransactions } from '@features/transactions/api/transactionsRepository';
import type { Transaction } from '@features/transactions/types';
import { FeatureScreen } from '@shared/components/FeatureScreen';
import { Body, Caption, Subtitle } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import {
  endOfMonth,
  formatMonthYear,
  monthKey,
  startOfMonth,
} from '@shared/utils/date';

type CategorySpending = {
  id: string;
  name: string;
  color: string;
  amount: number;
};

type BudgetProgress = {
  id: string;
  name: string;
  isArchived: boolean;
  spent: number;
  limit: number;
};

type MonthlyReport = {
  income: number;
  expense: number;
  categorySpending: CategorySpending[];
  budgets: BudgetProgress[];
};

function buildMonthlyReport(
  transactions: Transaction[],
  categories: Category[],
  effectiveBudgets: Awaited<ReturnType<typeof getEffectiveBudgets>>,
): MonthlyReport {
  let income = 0;
  let expense = 0;
  const amountsByCategory = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.type === 'in') {
      income += transaction.amount;
    } else {
      expense += transaction.amount;
      const categoryId = transaction.categoryId ?? '';
      amountsByCategory.set(
        categoryId,
        (amountsByCategory.get(categoryId) ?? 0) + transaction.amount,
      );
    }
  }

  const categoryById = new Map(
    categories.map(category => [category.id, category]),
  );
  const categorySpending = Array.from(amountsByCategory, ([id, amount]) => {
    const category = categoryById.get(id);
    return {
      id,
      name: category?.name ?? (id ? 'Nhãn không tồn tại' : 'Chưa phân loại'),
      color: category?.color ?? '#9CA3AF',
      amount,
    };
  }).sort((a, b) => b.amount - a.amount);

  const budgets = effectiveBudgets
    .map(budget => {
      const category = categoryById.get(budget.categoryId);
      if (!category) return null;
      return {
        id: budget.categoryId,
        name: category.name,
        isArchived: category.isArchived,
        spent: amountsByCategory.get(budget.categoryId) ?? 0,
        limit: budget.limitAmount,
      };
    })
    .filter((budget): budget is BudgetProgress => budget !== null)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

  return { income, expense, categorySpending, budgets };
}

async function loadMonthlyReport(
  year: number,
  month: number,
): Promise<MonthlyReport> {
  const range = {
    from: startOfMonth(year, month),
    to: endOfMonth(year, month),
  };
  const [transactions, categories, budgets] = await Promise.all([
    listTransactions(range),
    listCategories(true),
    getEffectiveBudgets(monthKey(year, month)),
  ]);
  return buildMonthlyReport(transactions, categories, budgets);
}

export function ReportScreen() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setLoadFailed(false);
      loadMonthlyReport(year, month)
        .then(result => {
          if (active) setReport(result);
        })
        .catch(error => {
          console.error('Lỗi tải báo cáo:', error);
          if (active) {
            setReport(null);
            setLoadFailed(true);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [year, month]),
  );

  const changeMonth = (offset: number) => {
    const next = new Date(year, month - 1 + offset, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth() + 1);
  };

  return (
    <FeatureScreen title="Báo cáo tài chính">
      <View className="flex-row items-center justify-between rounded-xl border border-neutral-200 px-2 py-2 dark:border-neutral-800">
        <Pressable
          accessibilityLabel="Tháng trước"
          accessibilityRole="button"
          className="p-2"
          onPress={() => changeMonth(-1)}
        >
          <ChevronLeft size={22} color="#737373" />
        </Pressable>
        <Subtitle>{formatMonthYear(year, month)}</Subtitle>
        <Pressable
          accessibilityLabel="Tháng sau"
          accessibilityRole="button"
          className="p-2"
          onPress={() => changeMonth(1)}
        >
          <ChevronRight size={22} color="#737373" />
        </Pressable>
      </View>

      {loading ? (
        <View className="items-center py-8">
          <ActivityIndicator />
        </View>
      ) : loadFailed ? (
        <Body className="text-red-600">Không thể tải báo cáo tháng này.</Body>
      ) : report ? (
        <>
          <View className="gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <Subtitle>Tổng quan</Subtitle>
            <View className="flex-row justify-between gap-2">
              <Caption>Tổng thu</Caption>
              <Body className="font-lato-bold text-green-600">
                {formatCurrency(report.income)}
              </Body>
            </View>
            <View className="flex-row justify-between gap-2">
              <Caption>Tổng chi</Caption>
              <Body className="font-lato-bold text-red-500">
                {formatCurrency(report.expense)}
              </Body>
            </View>
            <View className="flex-row justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
              <Caption>Chênh lệch thu chi</Caption>
              <Body className="font-lato-bold">
                {formatCurrency(report.income - report.expense)}
              </Body>
            </View>
          </View>

          <View className="gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <Subtitle>Chi tiêu theo nhãn</Subtitle>
            {report.categorySpending.length > 0 ? (
              report.categorySpending.map(category => {
                const percentage =
                  report.expense > 0
                    ? Math.round((category.amount / report.expense) * 100)
                    : 0;
                return (
                  <View key={category.id || 'uncategorized'} className="gap-1">
                    <View className="flex-row justify-between gap-2">
                      <Caption className="flex-1" numberOfLines={1}>
                        {category.name}
                      </Caption>
                      <Caption>{formatCurrency(category.amount)}</Caption>
                    </View>
                    <View className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                      <View
                        className="h-2 rounded-full"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: category.color,
                        }}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <Caption>Chưa có giao dịch chi trong tháng này.</Caption>
            )}
          </View>

          <View className="gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <Subtitle>Tiến độ hạn mức</Subtitle>
            {report.budgets.length > 0 ? (
              report.budgets.map(budget => {
                const percentage = Math.round(
                  (budget.spent / budget.limit) * 100,
                );
                const overLimit = budget.spent > budget.limit;
                return (
                  <View key={budget.id} className="gap-1">
                    <View className="flex-row justify-between gap-2">
                      <Caption className="flex-1" numberOfLines={1}>
                        {budget.name}
                        {budget.isArchived ? ' · đã ẩn' : ''}
                      </Caption>
                      <Caption>
                        {formatCurrency(budget.spent)} /{' '}
                        {formatCurrency(budget.limit)}
                      </Caption>
                    </View>
                    <View className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                      <View
                        className={`h-2 rounded-full ${
                          overLimit ? 'bg-red-500' : 'bg-green-600'
                        }`}
                        style={{ width: `${Math.min(100, percentage)}%` }}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <Caption>Chưa đặt hạn mức cho tháng này.</Caption>
            )}
          </View>
        </>
      ) : null}
    </FeatureScreen>
  );
}
