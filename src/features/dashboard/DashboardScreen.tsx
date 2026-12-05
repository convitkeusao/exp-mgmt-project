import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Circle,
  HandCoins,
  Pin,
  Plus,
  Settings2,
  Wallet,
} from 'lucide-react-native';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import {
  endOfMonth,
  formatMonthYear,
  monthKey,
  startOfDay,
  startOfMonth,
} from '@shared/utils/date';
import { ICON_MAP } from '@shared/constants/palette';
import { listAccounts } from '@features/accounts/api/accountsRepository';
import type { Account } from '@features/accounts/types';
import { listCategories } from '@features/categories/api/categoriesRepository';
import type { Category } from '@features/categories/types';
import { listTransactions } from '@features/transactions/api/transactionsRepository';
import type { Transaction } from '@features/transactions/types';
import {
  getEffectiveBudgets,
  getSpendingByCategory,
} from '@features/budgets/api/budgetsRepository';
import { listPlans } from '@features/plans/api/plansRepository';
import {
  getNotifications,
  pushOverBudgetNotifications,
} from '@features/notifications/api/notificationsService';
import {
  DEFAULT_HOME_CARD_VISIBILITY,
  getHomeCardVisibility,
  setHomeCardVisibility,
  type HomeCardId,
  type HomeCardVisibility,
} from '@shared/lib/db/appSettingsRepository';
import type { MainTabParamList } from '@app/navigation/RootNavigator';

type DashboardNavigationProp = BottomTabNavigationProp<MainTabParamList>;

const HOME_CARD_LABELS: Record<HomeCardId, string> = {
  today: 'Hôm nay',
  accounts: 'Ví của tôi',
  recentTransactions: 'Giao dịch gần đây',
  plans: 'Vay / Nợ',
};
const HOME_CARD_ORDER: HomeCardId[] = [
  'today',
  'accounts',
  'recentTransactions',
  'plans',
];

function Card({ children }: { children: React.ReactNode }) {
  return (
    <View className="mx-4 mt-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      {children}
    </View>
  );
}

function CardHeader({
  title,
  onPressMore,
}: {
  title: string;
  onPressMore?: () => void;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Subtitle>{title}</Subtitle>
      {onPressMore && (
        <Pressable
          onPress={onPressMore}
          className="flex-row items-center"
          hitSlop={8}
        >
          <Caption>Xem tất cả</Caption>
          <ChevronRight size={16} strokeWidth={2.5} color="#a3a3a3" />
        </Pressable>
      )}
    </View>
  );
}

export function DashboardScreen() {
  const navigation = useNavigation<DashboardNavigationProp>();
  const isDark = useColorScheme() === 'dark';

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthTransactions, setMonthTransactions] = useState<Transaction[]>([]);
  const [overBudget, setOverBudget] = useState<
    { categoryId: string; spent: number; limitAmount: number }[]
  >([]);
  const [activePlanCount, setActivePlanCount] = useState(0);
  const [overduePlanCount, setOverduePlanCount] = useState(0);
  const [todayIn, setTodayIn] = useState(0);
  const [todayOut, setTodayOut] = useState(0);
  const [visibility, setVisibility] = useState<HomeCardVisibility>(
    DEFAULT_HOME_CARD_VISIBILITY,
  );
  const [editMode, setEditMode] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map(c => [c.id, c])),
    [categories],
  );
  const totalBalance = useMemo(
    () => accounts.reduce((total, account) => total + account.balance, 0),
    [accounts],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    let loaded = false;
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const range = {
        from: startOfMonth(year, month),
        to: endOfMonth(year, month),
      };

      const [
        accountList,
        categoryList,
        transactionList,
        effectiveBudgets,
        spending,
        plans,
      ] = await Promise.all([
        listAccounts(),
        listCategories(true),
        listTransactions(range),
        getEffectiveBudgets(monthKey(year, month)),
        getSpendingByCategory(range),
        listPlans(),
      ]);

      setAccounts(accountList);
      setCategories(categoryList);
      setMonthTransactions(transactionList);
      setOverBudget(
        effectiveBudgets
          .map(b => ({
            categoryId: b.categoryId,
            spent: spending[b.categoryId] ?? 0,
            limitAmount: b.limitAmount,
          }))
          .filter(b => b.spent > b.limitAmount),
      );
      setActivePlanCount(plans.filter(p => p.status === 'active').length);
      setOverduePlanCount(
        plans.filter(
          p =>
            p.status === 'active' &&
            p.dueDate !== null &&
            p.dueDate < Date.now(),
        ).length,
      );

      const todayStart = startOfDay(now.getTime());
      const todayTransactions = transactionList.filter(
        transaction => startOfDay(transaction.date) === todayStart,
      );
      setTodayIn(todayTransactions.filter(t => t.type === 'in').length);
      setTodayOut(todayTransactions.filter(t => t.type === 'out').length);
      loaded = true;
    } catch (error) {
      console.error('Lỗi tải trang chủ:', error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }

    // Bắn thông báo hệ thống thật (nếu có nhãn vượt hạn mức) mỗi lần mở app — chạy nền,
    // không chặn màn hình chính vì đây chỉ là hiệu ứng phụ, không phải dữ liệu cần hiển thị.
    if (loaded) {
      getNotifications()
        .then(pushOverBudgetNotifications)
        .catch(error => console.error('Lỗi bắn thông báo:', error));
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load]);

  useEffect(() => {
    getHomeCardVisibility()
      .then(setVisibility)
      .catch(error => console.error('Lỗi tải tuỳ chỉnh Trang chủ:', error));
  }, []);

  const toggleCardVisibility = (cardId: HomeCardId) => {
    const next = { ...visibility, [cardId]: !visibility[cardId] };
    setVisibility(next);
    setHomeCardVisibility(next).catch(error =>
      console.error('Lỗi lưu tuỳ chỉnh Trang chủ:', error),
    );
  };

  const recentTransactions = monthTransactions.slice(0, 5);

  const reportLines = useMemo(() => {
    const lines: string[] = [];
    if (todayIn > 0 || todayOut > 0) {
      lines.push(
        `Hôm nay bạn đã ghi ${todayOut} giao dịch chi và ${todayIn} giao dịch thu.`,
      );
    }
    if (overBudget.length > 0) {
      lines.push(`${overBudget.length} nhãn đang vượt hạn mức.`);
    }
    if (overduePlanCount > 0) {
      lines.push(`${overduePlanCount} khoản vay/nợ đã đến hạn.`);
    }
    if (lines.length === 0) {
      lines.push('Không có sự kiện nào hôm nay.');
    }
    return lines;
  }, [todayIn, todayOut, overBudget.length, overduePlanCount]);

  const overBudgetPreview = overBudget.slice(0, 3);
  const NOTE_MIN_LINES = 5;
  const fillerLineCount = Math.max(
    0,
    NOTE_MIN_LINES - reportLines.length - overBudgetPreview.length,
  );

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white dark:bg-black">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (loadFailed) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white px-6 dark:bg-black">
        <Body className="text-center">Không thể tải dữ liệu trang chủ.</Body>
        <Pressable
          accessibilityRole="button"
          className="mt-4 rounded-lg bg-teal-600 px-5 py-3"
          onPress={() => {
            void load();
          }}
        >
          <Body className="font-lato-bold text-white">Thử lại</Body>
        </Pressable>
      </SafeAreaView>
    );
  }

  const currentDate = new Date();

  return (
    <SafeAreaView
      className="flex-1 bg-neutral-50 dark:bg-black"
      edges={['top']}
    >
      <ScrollView
        contentContainerClassName="pb-24"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between px-4 pt-2">
          <View>
            <Caption>
              {formatMonthYear(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
              )}
            </Caption>
            <Title>Tổng quan</Title>
          </View>
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
            onPress={() => setEditMode(v => !v)}
            hitSlop={8}
          >
            {editMode ? (
              <Check size={20} strokeWidth={2.5} color="#0D9488" />
            ) : (
              <Settings2
                size={20}
                strokeWidth={2.5}
                color={isDark ? '#ffffff' : '#000000'}
              />
            )}
          </Pressable>
        </View>

        {editMode && (
          <View className="mx-4 mt-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <Subtitle>Hiện/ẩn mục trên Trang chủ</Subtitle>
            <View className="mt-2">
              {HOME_CARD_ORDER.map(cardId => (
                <View
                  key={cardId}
                  className="flex-row items-center justify-between py-2"
                >
                  <View className="flex-1 pr-3">
                    <Body className="font-lato-bold">
                      {HOME_CARD_LABELS[cardId]}
                    </Body>
                  </View>
                  <Switch
                    value={visibility[cardId]}
                    onValueChange={() => toggleCardVisibility(cardId)}
                  />
                </View>
              ))}
            </View>
          </View>
        )}

        {visibility.today && (
          <View className="mx-4 mt-3 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 dark:border-neutral-700 dark:bg-neutral-900">
            <View className="flex-row items-center justify-between px-5 pb-1 pt-4">
              <Caption className="text-neutral-500 dark:text-neutral-400">
                Hôm nay
              </Caption>
              <Pin
                size={16}
                strokeWidth={2.5}
                color={isDark ? '#525252' : '#d4a373'}
              />
            </View>

            {reportLines.map(line => (
              <View
                key={line}
                className="h-10 justify-center border-b border-blue-100 px-5 dark:border-neutral-800"
              >
                <Body className="text-neutral-800 dark:text-neutral-100">
                  {line}
                </Body>
              </View>
            ))}

            {overBudgetPreview.map(b => {
              const category = categoryMap.get(b.categoryId);
              return (
                <Pressable
                  key={b.categoryId}
                  onPress={() =>
                    navigation.navigate('Manage', { screen: 'Budgets' })
                  }
                  className="h-10 flex-row items-center justify-between border-b border-blue-100 px-5 dark:border-neutral-800"
                >
                  <View className="flex-row items-center">
                    <AlertTriangle
                      size={14}
                      strokeWidth={2.5}
                      color="#EF4444"
                    />
                    <Caption className="ml-1.5 text-red-500">
                      {category?.name ?? b.categoryId}
                    </Caption>
                  </View>
                  <Caption className="text-red-500">
                    {formatCurrency(b.spent)} / {formatCurrency(b.limitAmount)}
                  </Caption>
                </Pressable>
              );
            })}

            {/* Kẻ thêm dòng trống cho đủ trang, kể cả khi ít nội dung — để card luôn nhìn
              giống 1 trang vở kẻ thật, không bị cụt ngủn khi chỉ có 1 dòng. */}
            {Array.from({ length: fillerLineCount }).map((_, i) => (
              <View
                key={`filler-${i}`}
                className="h-10 border-b border-blue-100 px-5 dark:border-neutral-800"
              />
            ))}
          </View>
        )}

        {visibility.accounts && (
          <Card>
            <CardHeader
              title="Ví của tôi"
              onPressMore={() =>
                navigation.navigate('Manage', { screen: 'Accounts' })
              }
            />
            <View className="mt-3 flex-row justify-between border-b border-neutral-200 pb-2 dark:border-neutral-800">
              <Caption>Tổng số dư các ví đang hoạt động</Caption>
              <Body className="font-lato-bold">
                {formatCurrency(totalBalance)}
              </Body>
            </View>
            <View className="mt-3">
              {accounts.slice(0, 4).map(account => {
                const Icon = ICON_MAP[account.icon] ?? Wallet;
                return (
                  <View key={account.id} className="mb-2 flex-row items-center">
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: account.color }}
                    >
                      <Icon size={18} strokeWidth={2.5} color="#ffffff" />
                    </View>
                    <Body className="ml-3 flex-1">{account.name}</Body>
                    <Body className="font-lato-bold">
                      {formatCurrency(account.balance)}
                    </Body>
                  </View>
                );
              })}
            </View>
          </Card>
        )}

        {visibility.recentTransactions && (
          <Card>
            <CardHeader
              title="Giao dịch gần đây"
              onPressMore={() => navigation.navigate('Transactions')}
            />
            <View className="mt-3">
              {recentTransactions.length === 0 ? (
                <Pressable
                  className="flex-row items-center justify-center rounded-lg bg-teal-600 py-3"
                  onPress={() =>
                    navigation.navigate('Transactions', {
                      focusQuickEntry: true,
                    })
                  }
                >
                  <Plus size={20} strokeWidth={2.5} color="#ffffff" />
                  <Body className="ml-1.5 font-lato-bold text-white">
                    Ghi giao dịch đầu tiên
                  </Body>
                </Pressable>
              ) : (
                recentTransactions.map(t => {
                  const category = t.categoryId
                    ? categoryMap.get(t.categoryId)
                    : undefined;
                  const Icon = category
                    ? ICON_MAP[category.icon] ?? Circle
                    : Circle;
                  return (
                    <View key={t.id} className="mb-2 flex-row items-center">
                      <View
                        className="h-9 w-9 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: category?.color ?? '#9CA3AF',
                        }}
                      >
                        <Icon size={18} strokeWidth={2.5} color="#ffffff" />
                      </View>
                      <Body className="ml-3 flex-1" numberOfLines={1}>
                        {category?.name ?? 'Chưa phân loại'}
                      </Body>
                      <Body
                        className={`font-lato-bold ${
                          t.type === 'in' ? 'text-green-600' : 'text-red-500'
                        }`}
                      >
                        {formatCurrency(t.amount)}
                      </Body>
                    </View>
                  );
                })
              )}
            </View>
          </Card>
        )}

        {visibility.plans && (
          <Card>
            <Pressable
              className="flex-row items-center justify-between"
              onPress={() => navigation.navigate('Manage', { screen: 'Plans' })}
            >
              <View className="flex-row items-center">
                <HandCoins
                  size={20}
                  strokeWidth={2.5}
                  color={isDark ? '#ffffff' : '#000000'}
                />
                <Body className="ml-2 font-lato-bold">
                  {activePlanCount} khoản Vay/Nợ đang hoạt động
                </Body>
              </View>
              <ChevronRight size={18} strokeWidth={2.5} color="#a3a3a3" />
            </Pressable>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
