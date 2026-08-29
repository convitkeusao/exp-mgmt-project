import { useNavigation } from '@react-navigation/native';
import { Pressable, View } from 'react-native';
import { Body, Subtitle, Title } from '@shared/components/Typography';

export function SettingsScreen() {
  const navigation = useNavigation();

  return (
    <View className="flex-1 items-center justify-center bg-white dark:bg-black">
      <Title>Settings</Title>
      <Subtitle className="mt-1">Manage your preferences</Subtitle>
      <Pressable
        className="mt-6 rounded-lg bg-neutral-900 px-4 py-2 dark:bg-white"
        onPress={() => navigation.goBack()}
      >
        <Body className="font-lato-bold text-white dark:text-black">Back</Body>
      </Pressable>
    </View>
  );
}
