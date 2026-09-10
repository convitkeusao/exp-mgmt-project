import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccountsScreen } from '@features/accounts/AccountsScreen';
import { BudgetsScreen } from '@features/budgets/BudgetsScreen';
import { CategoriesScreen } from '@features/categories/CategoriesScreen';
import { PlansScreen } from '@features/plans/PlansScreen';
import { TransactionsScreen } from '@features/transactions/TransactionsScreen';

// "Home" = màn Ví (AccountsScreen) — đây là màn mở đầu app, không có feature "home" riêng.
export type RootStackParamList = {
  Home: undefined;
  Categories: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Plans: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={AccountsScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="Budgets" component={BudgetsScreen} />
      <Stack.Screen name="Plans" component={PlansScreen} />
    </Stack.Navigator>
  );
}
