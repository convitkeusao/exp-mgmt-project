import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronLeft, Wallet } from 'lucide-react-native';
import type { ManageStackParamList } from '@app/navigation/RootNavigator';
import { Body, Caption, Title } from '@shared/components/Typography';
import { formatCurrency, parseVndAmountInput } from '@shared/utils/currency';
import {
  ACCOUNT_COLOR_OPTIONS,
  ACCOUNT_ICON_KEYS,
  DEFAULT_ACCOUNT_COLOR,
  DEFAULT_ICON,
  ICON_MAP,
} from '@shared/constants/palette';
import { createAccount, updateAccount } from './api/accountsRepository';

type AccountFormNavigationProp = NativeStackNavigationProp<
  ManageStackParamList,
  'AccountForm'
>;
type AccountFormRouteProp = RouteProp<ManageStackParamList, 'AccountForm'>;

export function AccountFormScreen() {
  const navigation = useNavigation<AccountFormNavigationProp>();
  const route = useRoute<AccountFormRouteProp>();
  const isDark = useColorScheme() === 'dark';

  const editingAccount = route.params?.account ?? null;
  const isEditingSystem = editingAccount?.isSystem ?? false;

  const [name, setName] = useState(editingAccount?.name ?? '');
  const [icon, setIcon] = useState<string>(
    editingAccount?.icon ?? DEFAULT_ICON,
  );
  const [color, setColor] = useState<string>(
    editingAccount?.color ?? DEFAULT_ACCOUNT_COLOR,
  );
  const [note, setNote] = useState(editingAccount?.note ?? '');
  const [balanceText, setBalanceText] = useState(
    editingAccount ? String(editingAccount.balance) : '0',
  );
  const [submitting, setSubmitting] = useState(false);

  const PreviewIcon = ICON_MAP[icon] ?? Wallet;

  const handleSubmit = async () => {
    const balance = parseVndAmountInput(balanceText);
    if (balance === null) {
      Alert.alert(
        'Số dư không hợp lệ',
        'Nhập số nguyên VND không âm, ví dụ 120.000.',
      );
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
            note: trimmedNote || null,
          });
        } else {
          await updateAccount(editingAccount.id, {
            name: name.trim(),
            icon,
            color,
            note: trimmedNote || null,
          });
        }
      } else {
        if (!name.trim()) return;
        await createAccount({
          name: name.trim(),
          balance,
          icon,
          color,
          note: trimmedNote || null,
        });
      }
      navigation.goBack();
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

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center gap-2 px-4 pt-2">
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
        <Title>{editingAccount ? 'Sửa ví' : 'Tạo ví mới'}</Title>
      </View>

      <ScrollView
        contentContainerClassName="px-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center py-4">
          <View
            className="h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: color }}
          >
            <PreviewIcon size={28} strokeWidth={2.5} color="#ffffff" />
          </View>
          <Body className="mt-2 font-lato-bold">
            {name.trim() || (isEditingSystem ? editingAccount?.name : 'Tên ví')}
          </Body>
          <Caption className="mt-0.5">
            {formatCurrency(
              editingAccount?.balance ?? parseVndAmountInput(balanceText) ?? 0,
            )}
          </Caption>
        </View>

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
            {ACCOUNT_ICON_KEYS.map(key => {
              const Icon = ICON_MAP[key];
              const selected = icon === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setIcon(key)}
                  className={`h-10 w-10 items-center justify-center rounded-full border-2 ${
                    selected
                      ? 'border-teal-600 bg-teal-600'
                      : 'border-transparent bg-neutral-200 dark:bg-neutral-800'
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={2.5}
                    color={
                      selected ? '#ffffff' : isDark ? '#a3a3a3' : '#525252'
                    }
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Caption className="mt-3">Màu</Caption>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-1"
        >
          <View className="flex-row gap-2">
            {ACCOUNT_COLOR_OPTIONS.map(hex => (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                className={`h-8 w-8 rounded-full border-2 ${
                  color === hex ? 'border-teal-600' : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </View>
        </ScrollView>

        {!editingAccount ? (
          <>
            <Caption className="mt-3">Số dư ban đầu (VND)</Caption>
            <TextInput
              value={balanceText}
              onChangeText={setBalanceText}
              keyboardType="numeric"
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
            />
          </>
        ) : (
          <View className="mt-3">
            <Caption>Số dư hiện tại</Caption>
            <Body className="mt-1 font-lato-bold">
              {formatCurrency(editingAccount.balance)}
            </Body>
          </View>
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
          className="mt-4 items-center rounded-lg bg-teal-600 py-2.5"
          onPress={handleSubmit}
          disabled={submitting || (!isEditingSystem && !name.trim())}
        >
          <Body className="font-lato-bold text-white">
            {submitting ? 'Đang lưu...' : editingAccount ? 'Lưu' : 'Tạo ví'}
          </Body>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
