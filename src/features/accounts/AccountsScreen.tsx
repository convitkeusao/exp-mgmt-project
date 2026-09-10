import { useCallback, useEffect, useState } from 'react';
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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  EyeOff,
  HandCoins,
  Pencil,
  PiggyBank,
  Receipt,
  Tag,
  Trash2,
  Wallet,
  Plus,
  X,
} from 'lucide-react-native';
import type { RootStackParamList } from '@app/navigation/RootNavigator';
import { Body, Caption, Title } from '@shared/components/Typography';
import { formatCurrency, parseAmountInput } from '@shared/utils/currency';
import {
  COLOR_OPTIONS,
  DEFAULT_COLOR,
  DEFAULT_ICON,
  ICON_KEYS,
  ICON_MAP,
} from '@shared/constants/palette';
import {
  archiveAccount,
  createAccount,
  deleteAccount,
  listAccounts,
  updateAccount,
} from './api/accountsRepository';
import type { Account } from './types';

type AccountsNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Home'
>;

export function AccountsScreen() {
  const navigation = useNavigation<AccountsNavigationProp>();
  const isDark = useColorScheme() === 'dark';
  const toggleIconColor = isDark ? '#000000' : '#ffffff';

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(DEFAULT_ICON);
  const [color, setColor] = useState<string>(DEFAULT_COLOR);
  const [note, setNote] = useState('');
  const [balanceText, setBalanceText] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      setAccounts(await listAccounts());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const resetForm = () => {
    setEditingAccount(null);
    setName('');
    setIcon(DEFAULT_ICON);
    setColor(DEFAULT_COLOR);
    setNote('');
    setBalanceText('0');
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (account: Account) => {
    setEditingAccount(account);
    setName(account.name);
    setIcon(account.icon);
    setColor(account.color);
    setNote(account.note ?? '');
    setBalanceText(String(account.balance));
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = async () => {
    const balance = parseAmountInput(balanceText);
    if (balance === null || balance < 0) {
      Alert.alert('Số dư không hợp lệ', 'Số dư phải là số >= 0.');
      return;
    }

    const trimmedNote = note.trim();

    setSubmitting(true);
    try {
      if (editingAccount) {
        if (editingAccount.isSystem) {
          // Ví hệ thống: trigger chỉ còn chặn UPDATE đụng cột `name`, icon/color/balance/note
          // sửa được bình thường — không được gửi `name` trong input này.
          await updateAccount(editingAccount.id, {
            icon,
            color,
            balance,
            note: trimmedNote || null,
          });
        } else {
          await updateAccount(editingAccount.id, {
            name: name.trim(),
            icon,
            color,
            balance,
            note: trimmedNote || null,
          });
        }
      } else {
        if (!name.trim()) return;
        await createAccount({
          name: name.trim(),
          icon,
          color,
          note: trimmedNote || null,
        });
      }
      closeForm();
      await loadAccounts();
    } catch (error) {
      console.error('Lỗi lưu ví:', error);
      const message = error instanceof Error ? error.message : '';
      if (message.includes('UNIQUE constraint failed')) {
        Alert.alert('Tên ví đã tồn tại', 'Đổi sang tên khác cho ví này.');
      } else {
        Alert.alert('Lỗi', 'Không thể lưu ví, thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = (account: Account) => {
    Alert.alert(
      'Ẩn ví?',
      `Ẩn "${account.name}" khỏi danh sách? Dữ liệu vẫn được giữ lại, không mất gì.`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Ẩn',
          onPress: async () => {
            try {
              await archiveAccount(account.id);
              await loadAccounts();
            } catch (error) {
              console.error('Lỗi ẩn ví:', error);
              Alert.alert('Lỗi', 'Không thể ẩn ví.');
            }
          },
        },
      ],
    );
  };

  const handleDelete = (account: Account) => {
    Alert.alert('Xoá ví?', `Xoá "${account.name}"? Không thể hoàn tác.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount(account.id);
            await loadAccounts();
          } catch (error) {
            console.error('Lỗi xoá ví:', error);
            Alert.alert('Lỗi', 'Không thể xoá ví.');
          }
        },
      },
    ]);
  };

  const isEditingSystem = editingAccount?.isSystem ?? false;

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pt-2">
        <Title>Ví của tôi</Title>
        <View className="flex-row gap-2">
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 dark:border-neutral-700"
            onPress={() => navigation.navigate('Transactions')}
          >
            <Receipt size={18} color={isDark ? '#ffffff' : '#000000'} />
          </Pressable>
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 dark:border-neutral-700"
            onPress={() => navigation.navigate('Plans')}
          >
            <HandCoins size={18} color={isDark ? '#ffffff' : '#000000'} />
          </Pressable>
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 dark:border-neutral-700"
            onPress={() => navigation.navigate('Budgets')}
          >
            <PiggyBank size={18} color={isDark ? '#ffffff' : '#000000'} />
          </Pressable>
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 dark:border-neutral-700"
            onPress={() => navigation.navigate('Categories')}
          >
            <Tag size={18} color={isDark ? '#ffffff' : '#000000'} />
          </Pressable>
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
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>{editingAccount ? 'Sửa ví' : 'Tạo ví mới'}</Caption>

          {!isEditingSystem && (
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="VD: Ngân hàng ABC"
              placeholderTextColor="#a3a3a3"
              maxLength={50}
              className="mt-2 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
            />
          )}

          <Caption className="mt-3">Icon</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              {ICON_KEYS.map(key => {
                const Icon = ICON_MAP[key];
                return (
                  <Pressable
                    key={key}
                    onPress={() => setIcon(key)}
                    className={`h-10 w-10 items-center justify-center rounded-full border-2 ${
                      icon === key
                        ? 'border-neutral-900 dark:border-white'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  >
                    <Icon size={18} color="#ffffff" />
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Caption className="mt-3">Màu</Caption>
          <View className="mt-1 flex-row flex-wrap gap-2">
            {COLOR_OPTIONS.map(hex => (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                className={`h-8 w-8 rounded-full border-2 ${
                  color === hex
                    ? 'border-neutral-900 dark:border-white'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </View>

          {editingAccount && (
            <>
              <Caption className="mt-3">Số dư</Caption>
              <TextInput
                value={balanceText}
                onChangeText={setBalanceText}
                keyboardType="numeric"
                className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
              />
            </>
          )}

          <Caption className="mt-3">Ghi chú (không bắt buộc)</Caption>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="VD: Ví dùng cho chi tiêu chung"
            placeholderTextColor="#a3a3a3"
            maxLength={200}
            multiline
            className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Pressable
            className="mt-4 items-center rounded-lg bg-neutral-900 py-2.5 dark:bg-white"
            onPress={handleSubmit}
            disabled={submitting || (!isEditingSystem && !name.trim())}
          >
            <Body className="font-lato-bold text-white dark:text-black">
              {submitting ? 'Đang lưu...' : editingAccount ? 'Lưu' : 'Tạo ví'}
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
          data={accounts}
          keyExtractor={item => item.id}
          contentContainerClassName="gap-3 px-4 py-4"
          renderItem={({ item }) => {
            const Icon = ICON_MAP[item.icon] ?? Wallet;
            return (
              <View className="flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.color }}
                >
                  <Icon size={20} color="#ffffff" />
                </View>
                <View className="ml-3 flex-1">
                  <Body className="font-lato-bold">{item.name}</Body>
                  <Caption>
                    {item.isSystem ? 'Ví mặc định' : 'Ví của bạn'}
                  </Caption>
                  <Body className="font-lato-bold">
                    {formatCurrency(item.balance)}
                  </Body>
                  {item.note ? <Caption>{item.note}</Caption> : null}
                </View>
                <Pressable className="p-2" onPress={() => openEditForm(item)}>
                  <Pencil size={18} color={isDark ? '#ffffff' : '#000000'} />
                </Pressable>
                {!item.isSystem && (
                  <>
                    <Pressable
                      className="p-2"
                      onPress={() => handleArchive(item)}
                    >
                      <EyeOff
                        size={18}
                        color={isDark ? '#ffffff' : '#000000'}
                      />
                    </Pressable>
                    <Pressable
                      className="p-2"
                      onPress={() => handleDelete(item)}
                    >
                      <Trash2 size={18} color="#EF4444" />
                    </Pressable>
                  </>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
