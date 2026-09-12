import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  House,
  LayoutGrid,
  Receipt,
  type LucideIcon,
} from 'lucide-react-native';
import { TabBarWithQuickAction } from './TabBarWithQuickAction';
import { AccountFormScreen } from '@features/accounts/AccountFormScreen';
import { AccountsScreen } from '@features/accounts/AccountsScreen';
import type { Account } from '@features/accounts/types';
import { BudgetsScreen } from '@features/budgets/BudgetsScreen';
import { CategoriesScreen } from '@features/categories/CategoriesScreen';
import { DashboardScreen } from '@features/dashboard/DashboardScreen';
import { ManageScreen } from '@features/manage/ManageScreen';
import { NotificationsScreen } from '@features/notifications/NotificationsScreen';
import { PlansScreen } from '@features/plans/PlansScreen';
import { TransactionsScreen } from '@features/transactions/TransactionsScreen';

// Tab "Quản lý" là 1 stack riêng (menu -> Accounts/Categories/Budgets/Plans) vì đây đều là
// các màn CRUD ít thao tác hàng ngày, gom chung 1 chỗ để thanh tab dưới chỉ còn 3 mục chính.
export type ManageStackParamList = {
  ManageHome: undefined;
  Accounts: undefined;
  AccountForm: { account?: Account } | undefined;
  Categories: undefined;
  Budgets: undefined;
  Plans: undefined;
  Notifications: undefined;
};

const ManageStack = createNativeStackNavigator<ManageStackParamList>();

function ManageStackNavigator() {
  return (
    <ManageStack.Navigator screenOptions={{ headerShown: false }}>
      <ManageStack.Screen name="ManageHome" component={ManageScreen} />
      <ManageStack.Screen name="Accounts" component={AccountsScreen} />
      <ManageStack.Screen name="AccountForm" component={AccountFormScreen} />
      <ManageStack.Screen name="Categories" component={CategoriesScreen} />
      <ManageStack.Screen name="Budgets" component={BudgetsScreen} />
      <ManageStack.Screen name="Plans" component={PlansScreen} />
      <ManageStack.Screen
        name="Notifications"
        component={NotificationsScreen}
      />
    </ManageStack.Navigator>
  );
}

export type MainTabParamList = {
  Dashboard: undefined;
  Transactions: { focusQuickEntry?: boolean } | undefined;
  Manage: NavigatorScreenParams<ManageStackParamList> | undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function makeTabBarIcon(Icon: LucideIcon) {
  return ({ color, size }: { color: string; size: number }) => (
    <Icon color={color} size={size + 2} strokeWidth={2.5} />
  );
}

export function RootNavigator() {
  return (
    <Tab.Navigator
      // TabBarWithQuickAction dùng hook (useSafeAreaInsets, useState) nên phải bọc qua JSX để
      // React Navigation mount như 1 component thật, không truyền thẳng tham chiếu hàm.
      // eslint-disable-next-line react/no-unstable-nested-components
      tabBar={props => <TabBarWithQuickAction {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Trang chủ',
          tabBarIcon: makeTabBarIcon(House),
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsScreen}
        options={{
          title: 'Giao dịch',
          tabBarIcon: makeTabBarIcon(Receipt),
        }}
      />
      <Tab.Screen
        name="Manage"
        component={ManageStackNavigator}
        options={{
          title: 'Quản lý',
          tabBarIcon: makeTabBarIcon(LayoutGrid),
        }}
      />
    </Tab.Navigator>
  );
}
