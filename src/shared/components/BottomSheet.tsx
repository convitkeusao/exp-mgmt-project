import { useEffect } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// Cùng đường cong Material dùng ở CustomTabBar.tsx, để mọi animation trong app có chung
// "cảm giác" chuyển động thay vì mỗi chỗ 1 kiểu easing khác nhau.
const EASING = Easing.bezier(0.4, 0, 0.2, 1);

// Bottom sheet dùng chung, tự vẽ bằng Modal + reanimated (chưa cài lib bottom-sheet riêng).
// Chỉ trượt lên/xuống + mờ backdrop, chưa hỗ trợ vuốt kéo — đủ dùng cho UI đầu tiên, có thể
// nâng cấp lên gesture kéo thả sau nếu cần.
export function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const progress = useSharedValue(0);

  useEffect(() => {
    // Mở chậm rãi hơn 1 chút (280ms) để cảm giác trượt lên có trọng lượng, đóng nhanh hơn
    // (200ms) cho gọn — bất đối xứng có chủ đích, không phải cùng 1 giá trị cho cả 2 chiều.
    progress.value = withTiming(visible ? 1 : 0, {
      duration: visible ? 280 : 200,
      easing: EASING,
    });
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.5,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * windowHeight }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View
        className="absolute inset-0 bg-black"
        style={backdropStyle}
      />
      <Pressable className="flex-1" onPress={onClose} />
      <Animated.View
        className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white dark:bg-neutral-900"
        style={[{ paddingBottom: insets.bottom + 16 }, sheetStyle]}
      >
        <View className="items-center pb-2 pt-3">
          <View className="h-1.5 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </View>
        {children}
      </Animated.View>
    </Modal>
  );
}
