import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ChevronLeft,
  EyeOff,
  Pencil,
  Trash2,
  Wallet,
  Plus,
} from 'lucide-react-native';
import type { ManageStackParamList } from '@app/navigation/RootNavigator';
import { Body, Caption, Title } from '@shared/components/Typography';
import { formatCurrency } from '@shared/utils/currency';
import { ICON_MAP } from '@shared/constants/palette';
import {
  archiveAccount,
  deleteAccount,
  listAccounts,
} from './api/accountsRepository';
import type { Account } from './types';

type AccountsNavigationProp = NativeStackNavigationProp<
  ManageStackParamList,
  'Accounts'
>;

export function AccountsScreen() {
  const navigation = useNavigation<AccountsNavigationProp>();
  const isDark = useColorScheme() === 'dark';

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const totalBalance = accounts.reduce(
    (total, account) => total + account.balance,
    0,
  );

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
    const unsubscribe = navigation.addListener('focus', loadAccounts);
    return unsubscribe;
  }, [navigation, loadAccounts]);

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
    Alert.alert(
      'Xoá ví?',
      `Xoá "${account.name}"? Ví có giao dịch sẽ được ẩn để giữ lịch sử.`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteAccount(account.id);
              if (result === 'archived') {
                Alert.alert(
                  'Đã ẩn ví',
                  'Ví này đã có giao dịch nên đã được ẩn khỏi danh sách để giữ lịch sử.',
                );
              }
              await loadAccounts();
            } catch (error) {
              console.error('Lỗi xoá ví:', error);
              Alert.alert('Lỗi', 'Không thể xoá ví.');
            }
          },
        },
      ],
    );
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
          <Title>Ví của tôi</Title>
        </View>
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          onPress={() => navigation.navigate('AccountForm')}
        >
          <Plus
            size={22}
            strokeWidth={2.5}
            color={isDark ? '#ffffff' : '#000000'}
          />
        </Pressable>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={item => item.id}
          contentContainerClassName="gap-3 px-4 py-4"
          ListHeaderComponent={
            <View className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <Caption>Tổng số dư các ví đang hoạt động</Caption>
              <Title className="mt-1">{formatCurrency(totalBalance)}</Title>
            </View>
          }
          renderItem={({ item }) => {
            const Icon = ICON_MAP[item.icon] ?? Wallet;
            return (
              <View className="flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.color }}
                >
                  <Icon size={22} strokeWidth={2.5} color="#ffffff" />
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
                <Pressable
                  className="p-2"
                  onPress={() =>
                    navigation.navigate('AccountForm', { account: item })
                  }
                >
                  <Pencil
                    size={20}
                    strokeWidth={2.5}
                    color={isDark ? '#ffffff' : '#000000'}
                  />
                </Pressable>
                {!item.isSystem && (
                  <>
                    <Pressable
                      className="p-2"
                      onPress={() => handleArchive(item)}
                    >
                      <EyeOff
                        size={20}
                        strokeWidth={2.5}
                        color={isDark ? '#ffffff' : '#000000'}
                      />
                    </Pressable>
                    <Pressable
                      className="p-2"
                      onPress={() => handleDelete(item)}
                    >
                      <Trash2 size={20} strokeWidth={2.5} color="#EF4444" />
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
