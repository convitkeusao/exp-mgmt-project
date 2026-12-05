import type { ReactNode } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, ScrollView, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Title } from './Typography';

type FeatureScreenProps = {
  title: string;
  children: ReactNode;
};

export function FeatureScreen({ title, children }: FeatureScreenProps) {
  const navigation = useNavigation();
  const isDark = useColorScheme() === 'dark';

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center gap-2 px-4 pt-2">
        <Pressable
          accessibilityLabel="Quay lại"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full"
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color={isDark ? '#ffffff' : '#000000'} />
        </Pressable>
        <View className="flex-1">
          <Title>{title}</Title>
        </View>
      </View>
      <ScrollView
        contentContainerClassName="gap-4 px-4 py-4"
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
