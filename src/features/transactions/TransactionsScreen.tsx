import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import {
  endOfMonth,
  formatDate,
  formatMonthYear,
  parseDateInput,
  startOfMonth,
} from '@shared/utils/date';
import { ICON_MAP } from '@shared/constants/palette';
import { listCategories } from '@features/categories/api/categoriesRepository';
import type { Category } from '@features/categories/types';
import {
  createTransaction,
  deleteTransaction,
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
  const toggleIconColor = isDark ? '#000000' : '#ffffff';

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [type, setType] = useState<TransactionType>('out');
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [dateText, setDateText] = useState(formatDate(Date.now()));
  const [submitting, setSubmitting] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map(c => [c.id, c])),
    [categories],
  );

  // Nhãn hệ thống (VD "Cảnh báo") không cho user tự gán vào giao dịch — chỉ để hiển thị
  // đúng nếu 1 giao dịch nào đó (tự động sinh sau này) đã dùng tới nó.
  const selectableCategories = useMemo(
    () => categories.filter(c => !c.isSystem),
    [categories],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const range = {
        from: startOfMonth(viewYear, viewMonth),
        to: endOfMonth(viewYear, viewMonth),
      };
      const [transactionList, categoryList] = await Promise.all([
        listTransactions(range),
        listCategories(),
      ]);
      setTransactions(transactionList);
      setCategories(categoryList);
    } finally {
      setLoading(false);
    }
  }, [viewYear, viewMonth]);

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
      const arr = map.get(t.date) ?? [];
      arr.push(t);
      map.set(t.date, arr);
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
    setCategoryId(transaction.categoryId);
    setNote(transaction.note);
    setDateText(formatDate(transaction.date));
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = async () => {
    const digitsOnly = amountText.replace(/[^0-9]/g, '');
    const amount = digitsOnly === '' ? NaN : Number(digitsOnly);
    if (Number.isNaN(amount) || amount <= 0) {
      Alert.alert('Số tiền không hợp lệ', 'Số tiền phải lớn hơn 0.');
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
          categoryId,
          note: note.trim(),
          date,
        });
      } else {
        await createTransaction({
          type,
          amount,
          categoryId,
          note: note.trim(),
          date,
        });
      }
      closeForm();
      await load();
    } catch (error) {
      console.error('Lỗi lưu giao dịch:', error);
      Alert.alert('Lỗi', 'Không thể lưu giao dịch, thử lại sau.');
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
            Alert.alert('Lỗi', 'Không thể xoá giao dịch.');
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

      <View className="mx-4 mt-3 flex-row items-center justify-between rounded-xl border border-neutral-200 px-2 py-2 dark:border-neutral-800">
        <Pressable className="p-2" onPress={goPrevMonth}>
          <ChevronLeft size={20} color={isDark ? '#ffffff' : '#000000'} />
        </Pressable>
        <Subtitle>{formatMonthYear(viewYear, viewMonth)}</Subtitle>
        <Pressable className="p-2" onPress={goNextMonth}>
          <ChevronRight size={20} color={isDark ? '#ffffff' : '#000000'} />
        </Pressable>
      </View>

      <View className="mx-4 mt-3 flex-row justify-between">
        <View>
          <Caption>Thu</Caption>
          <Body className="font-lato-bold text-green-600">
            +{formatCurrency(totalIn)}
          </Body>
        </View>
        <View>
          <Caption>Chi</Caption>
          <Body className="font-lato-bold text-red-500">
            -{formatCurrency(totalOut)}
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
                    ? 'border-neutral-900 dark:border-white'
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
                      selected
                        ? 'border-neutral-900 dark:border-white'
                        : 'border-transparent'
                    }`}
                  >
                    <View
                      className="h-10 w-10 items-center justify-center rounded-full"
                      style={{ backgroundColor: category.color }}
                    >
                      <Icon size={18} color="#ffffff" />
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
            className="mt-4 items-center rounded-lg bg-neutral-900 py-2.5 dark:bg-white"
            onPress={handleSubmit}
            disabled={submitting || !amountText.trim()}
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
            <Caption className="mt-8 text-center">
              Chưa có giao dịch nào trong tháng này.
            </Caption>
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
                  <Icon size={18} color="#ffffff" />
                </View>
                <View className="ml-3 flex-1">
                  <Body className="font-lato-bold">
                    {category?.name ?? 'Chưa phân loại'}
                  </Body>
                  {item.note ? <Caption>{item.note}</Caption> : null}
                </View>
                <Body
                  className={`font-lato-bold ${
                    item.type === 'in' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {item.type === 'in' ? '+' : '-'}
                  {formatCurrency(item.amount)}
                </Body>
                <Pressable
                  className="ml-2 p-1"
                  onPress={() => handleDelete(item)}
                >
                  <Trash2 size={16} color="#EF4444" />
                </Pressable>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
