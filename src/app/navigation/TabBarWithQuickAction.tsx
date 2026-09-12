import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Plus, Zap } from 'lucide-react-native';
import { BottomSheet } from '@shared/components/BottomSheet';
import { Body, Subtitle } from '@shared/components/Typography';
import { CustomTabBar } from './CustomTabBar';

const PRIMARY_COLOR = '#0D9488';
const QUICK_BUTTON_SIZE = 48;

// Navbar tách thành 2 khối nổi riêng, có khoảng hở ở giữa thay vì 1 thanh liền mạch: khối
// trái là viên thuốc chứa 3 tab thật (CustomTabBar, tự co giãn theo tab đang chọn bên trong),
// khối phải là 1 khối tròn riêng cho nút thao tác nhanh — đứng cố định tại vị trí này, không
// đè/chồng lên khối trái bất kể tab nào đang giãn ra.
export function TabBarWithQuickAction(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  return (
    <View
      className="flex-row items-center gap-3 px-4 pt-2"
      style={{ paddingBottom: insets.bottom + 10 }}
    >
      <View
        className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-white px-2 py-1.5 shadow-lg dark:bg-neutral-900"
        style={{ elevation: 6 }}
      >
        <CustomTabBar {...props} />
      </View>

      <View
        className="items-center justify-center rounded-full bg-white p-1.5 shadow-lg dark:bg-neutral-900"
        style={{ elevation: 6 }}
      >
        <Pressable
          className="items-center justify-center rounded-full"
          style={{
            height: QUICK_BUTTON_SIZE,
            width: QUICK_BUTTON_SIZE,
            backgroundColor: PRIMARY_COLOR,
          }}
          onPress={() => setOpen(true)}
        >
          <Zap size={22} strokeWidth={2.5} color="#ffffff" fill="#ffffff" />
        </Pressable>
      </View>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <View className="px-5 pb-2">
          <Subtitle>Thao tác nhanh</Subtitle>
        </View>
        <Pressable
          className="mx-5 mt-3 flex-row items-center justify-center rounded-xl bg-teal-600 py-3"
          onPress={() => {
            setOpen(false);
            props.navigation.navigate('Transactions', {
              focusQuickEntry: true,
            });
          }}
        >
          <Plus size={20} strokeWidth={2.5} color="#ffffff" />
          <Body className="ml-1.5 font-lato-bold text-white">
            Ghi giao dịch nhanh
          </Body>
        </Pressable>
      </BottomSheet>
    </View>
  );
}
