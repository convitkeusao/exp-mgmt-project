import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import { listTransactions } from '@features/transactions/api/transactionsRepository';
import { FeatureScreen } from '@shared/components/FeatureScreen';
import { Body, Caption, Subtitle } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import { endOfMonth, formatMonthYear, startOfMonth } from '@shared/utils/date';

type MonthlyReport = {
  monthLabel: string;
  income: number;
  expense: number;
};

async function loadCurrentMonth(): Promise<MonthlyReport> {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const transactions = await listTransactions({
    from: startOfMonth(year, month),
    to: endOfMonth(year, month),
  });
  const totals = { income: 0, expense: 0 };
  for (const transaction of transactions) {
    totals[transaction.type === 'in' ? 'income' : 'expense'] +=
      transaction.amount;
  }
  return { ...totals, monthLabel: formatMonthYear(year, month) };
}

export function ReportScreen() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReport(null);
      setLoadFailed(false);
      loadCurrentMonth()
        .then(result => {
          if (active) setReport(result);
        })
        .catch(() => {
          if (active) setLoadFailed(true);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <FeatureScreen title="Báo cáo tài chính">
      {report ? (
        <View className="gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Subtitle>{report.monthLabel}</Subtitle>
          <View className="flex-row justify-between gap-2">
            <Caption>Tổng thu</Caption>
            <Body>{formatCurrency(report.income)}</Body>
          </View>
          <View className="flex-row justify-between gap-2">
            <Caption>Tổng chi</Caption>
            <Body>{formatCurrency(report.expense)}</Body>
          </View>
          <View className="flex-row justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
            <Caption>Chênh lệch thu chi</Caption>
            <Body>{formatCurrency(report.income - report.expense)}</Body>
          </View>
        </View>
      ) : loadFailed ? (
        <Body className="text-red-600">Không thể tải báo cáo.</Body>
      ) : (
        <ActivityIndicator />
      )}
    </FeatureScreen>
  );
}
