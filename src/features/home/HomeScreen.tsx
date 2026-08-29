import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, View } from 'react-native';
import type { RootStackParamList } from '@app/navigation/RootNavigator';
import { Body, Title } from '@shared/components/Typography';

type HomeNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigationProp>();

  return (
    <View className="flex-1 items-center justify-center bg-white dark:bg-black">
      <Title>MyProject</Title>
      <Body className="mt-2">NativeWind + React Navigation base is ready.</Body>
      <Pressable
        className="mt-6 rounded-lg bg-neutral-900 px-4 py-2 dark:bg-white"
        onPress={() => navigation.navigate('Settings')}
      >
        <Body className="font-lato-bold text-white dark:text-black">
          Go to Settings
        </Body>
      </Pressable>
      <Pressable
        className="mt-3 rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-700"
        onPress={() => navigation.navigate('Styleguide')}
      >
        <Body className="font-lato-bold">Xem Styleguide</Body>
      </Pressable>
      <Pressable
        className="mt-3 rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-700"
        onPress={() => navigation.navigate('Posts')}
      >
        <Body className="font-lato-bold">Xem Posts (API demo)</Body>
      </Pressable>
    </View>
  );
}
