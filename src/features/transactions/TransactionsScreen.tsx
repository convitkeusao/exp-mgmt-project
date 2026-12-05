import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  SectionList,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import type { TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import type { MainTabParamList } from '@app/navigation/RootNavigator';
import { EmptyState } from '@shared/components/EmptyState';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency, parseVndAmountInput } from '@shared/utils/currency';
import {
  endOfMonth,
  formatDate,
  formatMonthYear,
  parseDateInput,
  startOfDay,
  startOfMonth,
} from '@shared/utils/date';
import { ICON_MAP } from '@shared/constants/palette';
import { listAccounts } from '@features/accounts/api/accountsRepository';
import type { Account } from '@features/accounts/types';
import { listCategories } from '@features/categories/api/categoriesRepository';
import type { Category } from '@features/categories/types';
import { parseQuickEntry } from './api/quickEntryParser';
import {
  createTransaction,
  deleteTransaction,
  InactiveAccountError,
  InsufficientBalanceError,
  listTransactions,
  updateTransaction,
} from './api/transactionsRepository';
import type { Transaction, TransactionType } from './types';

type Section = {
  title: string;
  date: number;
  data: Transaction[];
};

const today = new Date();

export function TransactionsScreen() {
  const isDark = useColorScheme() === 'dark';
  const route = useRoute<RouteProp<MainTabParamList, 'Transactions'>>();
  const quickInputRef = useRef<TextInputInstance>(null);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [type, setType] = useState<TransactionType>('out');
  const [amountText, setAmountText] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [dateText, setDateText] = useState(formatDate(Date.now()));
  const [submitting, setSubmitting] = useState(false);
  const [quickText, setQuickText] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map(c => [c.id, c])),
    [categories],
  );

  // Nhãn hệ thống (VD "Cảnh báo") không cho user tự gán vào giao dịch — chỉ để hiển thị
  // đúng nếu 1 giao dịch nào đó (tự động sinh sau này) đã dùng tới nó.
  const selectableCategories = useMemo(
    () => categories.filter(c => !c.isArchived),
    [categories],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const range = {
        from: startOfMonth(viewYear, viewMonth),
        to: endOfMonth(viewYear, viewMonth),
      };
      const [transactionList, categoryList, accountList] = await Promise.all([
        listTransactions(range),
        listCategories(),
        listAccounts(),
      ]);
      setTransactions(transactionList);
      setCategories(categoryList);
      setAccounts(accountList);
    } finally {
      setLoading(false);
    }
  }, [viewYear, viewMonth]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (route.params?.focusQuickEntry) {
      // Gọi focus() ngay lúc màn hình vừa mount thường bị Android bỏ qua vì
      // animation chuyển tab chưa chạy xong (view chưa thực sự interactive).
      const timer = setTimeout(() => quickInputRef.current?.focus(), 350);
      return () => clearTimeout(timer);
    }
  }, [route.params]);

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

  const { totalIn, totalOut } = useMemo(() => {
    let sumIn = 0;
    let sumOut = 0;
    for (const t of transactions) {
      if (t.type === 'in') sumIn += t.amount;
      else sumOut += t.amount;
    }
    return { totalIn: sumIn, totalOut: sumOut };
  }, [transactions]);

  const sections: Section[] = useMemo(() => {
    const map = new Map<number, Transaction[]>();
    for (const t of transactions) {
      const day = startOfDay(t.date);
      const arr = map.get(day) ?? [];
      arr.push(t);
      map.set(day, arr);
    }
    return Array.from(map.entries()).map(([date, data]) => ({
      title: formatDate(date),
      date,
      data,
    }));
  }, [transactions]);

  const resetForm = () => {
    setEditingTransaction(null);
    setType('out');
    setAmountText('');
    setAccountId(accounts[0]?.id ?? null);
    setCategoryId(null);
    setNote('');
    setDateText(formatDate(Date.now()));
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setType(transaction.type);
    setAmountText(String(transaction.amount));
    setAccountId(transaction.accountId);
    setCategoryId(transaction.categoryId);
    setNote(transaction.note);
    setDateText(formatDate(transaction.date));
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleQuickEntry = () => {
    if (!quickText.trim()) return;
    const parsed = parseQuickEntry(quickText, categories);
    setEditingTransaction(null);
    setType(parsed.type);
    setAmountText(parsed.amount !== null ? String(parsed.amount) : '');
    setAccountId(accounts[0]?.id ?? null);
    setCategoryId(parsed.categoryId);
    setNote(parsed.note);
    setDateText(formatDate(Date.now()));
    setQuickText('');
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    const amount = parseVndAmountInput(amountText);
    if (amount === null || amount <= 0) {
      Alert.alert(
        'Số tiền không hợp lệ',
        'Nhập số nguyên VND lớn hơn 0, ví dụ 120.000.',
      );
      return;
    }

    if (!accountId) {
      Alert.alert('Chưa chọn ví', 'Chọn ví để trừ/cộng tiền vào.');
      return;
    }

    const date = parseDateInput(dateText);
    if (date === null) {
      Alert.alert('Ngày không hợp lệ', 'Nhập đúng định dạng DD/MM/YYYY.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, {
          type,
          amount,
          accountId,
          categoryId,
          note: note.trim(),
          date,
        });
      } else {
        await createTransaction({
          type,
          amount,
          accountId,
          categoryId,
          note: note.trim(),
          date,
        });
      }
      closeForm();
      await load();
    } catch (error) {
      console.error('Lỗi lưu giao dịch:', error);
      const message = error instanceof Error ? error.message : '';
      if (error instanceof InsufficientBalanceError) {
        Alert.alert(
          'Số dư ví không đủ',
          `Ví còn ${formatCurrency(error.available)}, cần thêm ${formatCurrency(
            error.required,
          )}.`,
        );
      } else if (error instanceof InactiveAccountError) {
        Alert.alert('Ví không còn hoạt động', error.message);
      } else if (message.includes('CHECK constraint failed')) {
        Alert.alert('Số tiền không hợp lệ', 'Kiểm tra lại số tiền giao dịch.');
      } else {
        Alert.alert('Lỗi', 'Không thể lưu giao dịch, thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (transaction: Transaction) => {
    Alert.alert('Xoá giao dịch?', 'Không thể hoàn tác.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTransaction(transaction.id);
            await load();
          } catch (error) {
            console.error('Lỗi xoá giao dịch:', error);
            const message = error instanceof Error ? error.message : '';
            if (error instanceof InsufficientBalanceError) {
              Alert.alert(
                'Không thể xoá',
                `Xoá giao dịch này sẽ làm số dư ví âm. Ví còn ${formatCurrency(
                  error.available,
                )}, cần thêm ${formatCurrency(error.required)}.`,
              );
            } else if (message.includes('CHECK constraint failed')) {
              Alert.alert(
                'Không thể xoá',
                'Xoá giao dịch này sẽ làm số dư ví âm — kiểm tra lại các giao dịch khác trên ví đó trước.',
              );
            } else {
              Alert.alert('Lỗi', 'Không thể xoá giao dịch.');
            }
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pt-2">
        <Title>Giao dịch</Title>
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

      <View className="mx-4 mt-3 flex-row items-center gap-2">
        <TextInput
          ref={quickInputRef}
          value={quickText}
          onChangeText={setQuickText}
          placeholder='Ghi nhanh: "ăn hết 500k"'
          placeholderTextColor="#a3a3a3"
          onSubmitEditing={handleQuickEntry}
          returnKeyType="done"
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
        />
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-lg border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          onPress={handleQuickEntry}
        >
          <Sparkles
            size={20}
            strokeWidth={2.5}
            color={isDark ? '#ffffff' : '#000000'}
          />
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

      <View className="mx-4 mt-3 flex-row justify-between">
        <View>
          <Caption>Thu</Caption>
          <Body className="font-lato-bold text-green-600">
            {formatCurrency(totalIn)}
          </Body>
        </View>
        <View>
          <Caption>Chi</Caption>
          <Body className="font-lato-bold text-red-500">
            {formatCurrency(totalOut)}
          </Body>
        </View>
        <View>
          <Caption>Chênh lệch</Caption>
          <Body className="font-lato-bold">
            {formatCurrency(totalIn - totalOut)}
          </Body>
        </View>
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>
            {editingTransaction ? 'Sửa giao dịch' : 'Ghi giao dịch'}
          </Caption>

          <View className="mt-2 flex-row gap-2">
            <Pressable
              onPress={() => setType('out')}
              className={`flex-1 items-center rounded-lg border py-2 ${
                type === 'out'
                  ? 'border-red-500 bg-red-500'
                  : 'border-neutral-300 dark:border-neutral-700'
              }`}
            >
              <Body className={type === 'out' ? 'text-white' : undefined}>
                Chi
              </Body>
            </Pressable>
            <Pressable
              onPress={() => setType('in')}
              className={`flex-1 items-center rounded-lg border py-2 ${
                type === 'in'
                  ? 'border-green-600 bg-green-600'
                  : 'border-neutral-300 dark:border-neutral-700'
              }`}
            >
              <Body className={type === 'in' ? 'text-white' : undefined}>
                Thu
              </Body>
            </Pressable>
          </View>

          <Caption className="mt-3">Số tiền</Caption>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="#a3a3a3"
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">Ví</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              {accounts.map(account => {
                const Icon = ICON_MAP[account.icon] ?? Circle;
                const selected = accountId === account.id;
                return (
                  <Pressable
                    key={account.id}
                    onPress={() => setAccountId(account.id)}
                    className={`flex-row items-center rounded-full border-2 py-1.5 pl-1.5 pr-3 ${
                      selected
                        ? 'border-teal-600'
                        : 'border-transparent bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <View
                      className="h-7 w-7 items-center justify-center rounded-full"
                      style={{ backgroundColor: account.color }}
                    >
                      <Icon size={16} strokeWidth={2.5} color="#ffffff" />
                    </View>
                    <Caption className="ml-2">{account.name}</Caption>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Caption className="mt-3">Nhãn</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setCategoryId(null)}
                className={`items-center justify-center rounded-full border-2 px-3 py-2 ${
                  categoryId === null
                    ? 'border-teal-600'
                    : 'border-transparent bg-neutral-200 dark:bg-neutral-800'
                }`}
              >
                <Caption>Chưa phân loại</Caption>
              </Pressable>
              {selectableCategories.map(category => {
                const Icon = ICON_MAP[category.icon] ?? Circle;
                const selected = categoryId === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setCategoryId(category.id)}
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

          <Caption className="mt-3">Ngày</Caption>
          <View className="mt-1 flex-row gap-2">
            <TextInput
              value={dateText}
              onChangeText={setDateText}
              placeholder="DD/MM/YYYY"
              placeholderTextColor="#a3a3a3"
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
            />
            <Pressable
              className="items-center justify-center rounded-lg border border-neutral-300 px-3 dark:border-neutral-700"
              onPress={() => setDateText(formatDate(Date.now()))}
            >
              <Caption>Hôm nay</Caption>
            </Pressable>
          </View>

          <Caption className="mt-3">Ghi chú (không bắt buộc)</Caption>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="VD: Ăn trưa với đồng nghiệp"
            placeholderTextColor="#a3a3a3"
            maxLength={200}
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Pressable
            className="mt-4 items-center rounded-lg bg-teal-600 py-2.5"
            onPress={handleSubmit}
            disabled={submitting || !amountText.trim() || !accountId}
          >
            <Body className="font-lato-bold text-white dark:text-black">
              {submitting
                ? 'Đang lưu...'
                : editingTransaction
                ? 'Lưu'
                : 'Ghi lại'}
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
              title="Chưa có giao dịch nào"
              description="Bấm nút + hoặc dùng ghi nhanh phía trên để thêm giao dịch đầu tiên trong tháng này."
            />
          }
          renderSectionHeader={({ section }) => (
            <Subtitle className="mb-2 mt-4">{section.title}</Subtitle>
          )}
          renderItem={({ item }) => {
            const category = item.categoryId
              ? categoryMap.get(item.categoryId)
              : undefined;
            const Icon = category ? ICON_MAP[category.icon] ?? Circle : Circle;
            return (
              <Pressable
                onLongPress={() => handleDelete(item)}
                onPress={() => openEditForm(item)}
                className="mb-2 flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: category?.color ?? '#9CA3AF' }}
                >
                  <Icon size={20} strokeWidth={2.5} color="#ffffff" />
                </View>
                <View className="ml-3 flex-1">
                  <Body className="font-lato-bold">
                    {category?.name ?? 'Chưa phân loại'}
                  </Body>
                  <Caption>{item.accountName ?? 'Ví không tồn tại'}</Caption>
                  {item.note ? <Caption>{item.note}</Caption> : null}
                </View>
                <Body
                  className={`font-lato-bold ${
                    item.type === 'in' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {formatCurrency(item.amount)}
                </Body>
                <Pressable
                  className="ml-2 p-1"
                  onPress={() => handleDelete(item)}
                >
                  <Trash2 size={18} strokeWidth={2.5} color="#EF4444" />
                </Pressable>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
