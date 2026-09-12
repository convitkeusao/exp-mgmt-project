import { Pressable, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  ChevronRight,
  HandCoins,
  PiggyBank,
  Tag,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Body, Caption, Title } from '@shared/components/Typography';
import type { ManageStackParamList } from '@app/navigation/RootNavigator';

type ManageNavigationProp = NativeStackNavigationProp<
  ManageStackParamList,
  'ManageHome'
>;

type MenuItem = {
  key: keyof ManageStackParamList &
    ('Accounts' | 'Categories' | 'Budgets' | 'Plans' | 'Notifications');
  label: string;
  description: string;
  icon: LucideIcon;
};

const MENU_ITEMS: MenuItem[] = [
  {
    key: 'Accounts',
    label: 'Tài khoản / Ví',
    description: 'Quản lý các nguồn tiền',
    icon: Wallet,
  },
  {
    key: 'Categories',
    label: 'Nhãn chi tiêu',
    description: 'Danh mục thu chi',
    icon: Tag,
  },
  {
    key: 'Budgets',
    label: 'Hạn mức',
    description: 'Ngân sách theo tháng',
    icon: PiggyBank,
  },
  {
    key: 'Plans',
    label: 'Vay / Cho vay / Tiết kiệm',
    description: 'Theo dõi các khoản ngoài chi tiêu hàng ngày',
    icon: HandCoins,
  },
  {
    key: 'Notifications',
    label: 'Thông báo',
    description: 'Vượt hạn mức, khoản vay/nợ đến hạn',
    icon: Bell,
  },
];

export function ManageScreen() {
  const navigation = useNavigation<ManageNavigationProp>();
  const isDark = useColorScheme() === 'dark';

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="px-4 pt-2">
        <Title>Quản lý</Title>
      </View>

      <View className="mt-4 gap-3 px-4">
        {MENU_ITEMS.map(item => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              onPress={() => navigation.navigate(item.key)}
              className="flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
            >
              <View className="h-11 w-11 items-center justify-center">
                <Icon
                  size={24}
                  strokeWidth={2.5}
                  color={isDark ? '#ffffff' : '#000000'}
                />
              </View>
              <View className="ml-3 flex-1">
                <Body className="font-lato-bold">{item.label}</Body>
                <Caption>{item.description}</Caption>
              </View>
              <ChevronRight
                size={22}
                strokeWidth={2.5}
                color={isDark ? '#525252' : '#a3a3a3'}
              />
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
