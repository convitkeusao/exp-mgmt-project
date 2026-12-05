import { Pressable, ScrollView, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Banknote,
  Bell,
  ChevronRight,
  Download,
  HandCoins,
  Landmark,
  PiggyBank,
  Tag,
  TrendingUp,
  Upload,
  Users,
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
  key: Exclude<keyof ManageStackParamList, 'ManageHome' | 'AccountForm' | 'Plans'>;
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
    key: 'Report',
    label: 'Báo cáo tài chính',
    description: 'Tổng thu và chi trong tháng',
    icon: TrendingUp,
  },
  {
    key: 'Contacts',
    label: 'Liên hệ',
    description: 'Danh bạ tài chính',
    icon: Users,
  },
  {
    key: 'Loans',
    label: 'Khoản vay',
    description: 'Theo dõi các khoản cần trả',
    icon: Landmark,
  },
  {
    key: 'Lending',
    label: 'Khoản cho vay',
    description: 'Theo dõi các khoản cần thu hồi',
    icon: HandCoins,
  },
  {
    key: 'Savings',
    label: 'Mục tiêu tiết kiệm',
    description: 'Theo dõi các mục tiêu tích lũy',
    icon: Banknote,
  },
  {
    key: 'Backup',
    label: 'Xuất dữ liệu sao lưu',
    description: 'Sao lưu dữ liệu ứng dụng',
    icon: Download,
  },
  {
    key: 'Restore',
    label: 'Khôi phục dữ liệu',
    description: 'Nhập dữ liệu từ bản sao lưu',
    icon: Upload,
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

      <ScrollView contentContainerClassName="gap-3 px-4 pb-6 pt-4">
        {MENU_ITEMS.map(item => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              onPress={() => navigation.navigate(item.key)}
              accessibilityRole="button"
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
      </ScrollView>
    </SafeAreaView>
  );
}
