import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CategoriesScreen } from '@features/categories/CategoriesScreen';
import { HomeScreen } from '@features/home/HomeScreen';
import { PostsScreen } from '@features/posts/PostsScreen';
import { SettingsScreen } from '@features/settings/SettingsScreen';
import { StyleguideScreen } from '@features/styleguide/StyleguideScreen';

export type RootStackParamList = {
  Home: undefined;
  Categories: undefined;
  Settings: undefined;
  Styleguide: undefined;
  Posts: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Styleguide" component={StyleguideScreen} />
      <Stack.Screen name="Posts" component={PostsScreen} />
    </Stack.Navigator>
  );
}
