import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CategoriesScreen } from '@features/categories/CategoriesScreen';
import { HomeScreen } from '@features/home/HomeScreen';
import { TransactionsScreen } from '@features/transactions/TransactionsScreen';

export type RootStackParamList = {
  Home: undefined;
  Categories: undefined;
  Transactions: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
    </Stack.Navigator>
  );
}
