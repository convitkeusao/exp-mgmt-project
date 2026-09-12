import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronLeft, Clock, TriangleAlert } from 'lucide-react-native';
import type { ManageStackParamList } from '@app/navigation/RootNavigator';
import { EmptyState } from '@shared/components/EmptyState';
import { Body, Caption, Title } from '@shared/components/Typography';
import type { NotificationItem, NotificationKind } from './types';
import {
  getNotifications,
  pushOverBudgetNotifications,
} from './api/notificationsService';

type NotificationsNavigationProp = NativeStackNavigationProp<
  ManageStackParamList,
  'Notifications'
>;

const KIND_STYLE: Record<
  NotificationKind,
  { icon: typeof TriangleAlert; color: string }
> = {
  over_budget: { icon: TriangleAlert, color: '#EF4444' },
  plan_overdue: { icon: TriangleAlert, color: '#EF4444' },
  plan_due_soon: { icon: Clock, color: '#F59E0B' },
};

export function NotificationsScreen() {
  const navigation = useNavigation<NotificationsNavigationProp>();
  const isDark = useColorScheme() === 'dark';

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const notifications = await getNotifications();
      setItems(notifications);
      await pushOverBudgetNotifications(notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load]);

  const goToItem = (kind: NotificationKind) => {
    if (kind === 'over_budget') {
      navigation.navigate('Budgets');
    } else {
      navigation.navigate('Plans');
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
        <Title>Thông báo</Title>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <EmptyState
            title="Không có thông báo nào"
            description="Vượt hạn mức chi tiêu hoặc khoản vay/nợ đến hạn sẽ hiện ở đây."
          />
        </View>
      ) : (
        <View className="mt-4 gap-3 px-4">
          {items.map(item => {
            const { icon: Icon, color } = KIND_STYLE[item.kind];
            return (
              <Pressable
                key={item.id}
                onPress={() => goToItem(item.kind)}
                className="flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: color }}
                >
                  <Icon size={22} strokeWidth={2.5} color="#ffffff" />
                </View>
                <View className="ml-3 flex-1">
                  <Body className="font-lato-bold">{item.title}</Body>
                  <Caption>{item.description}</Caption>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}
