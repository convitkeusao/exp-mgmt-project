import { useState } from 'react';
import { Pressable, View, useColorScheme } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Body } from '@shared/components/Typography';

const PRIMARY_COLOR = '#0D9488';
const PRIMARY_COLOR_TRANSPARENT = 'rgba(13, 148, 136, 0)';
const INACTIVE_COLOR = '#9CA3AF';
const PILL_HEIGHT = 44;
const DURATION = 260;
// Đường cong chuẩn Material (ease-in-out nhẹ, không giật ở 2 đầu) — dùng chung cho mọi
// animation trong navbar để đồng bộ cảm giác.
const EASING = Easing.bezier(0.4, 0, 0.2, 1);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Tab đang chọn "nở" ra thành 1 viên nang màu chủ lực gồm icon + tên trắng; các tab còn lại
// chỉ hiện icon xám trên nền trắng.
// Trước đây dùng "flex" (2 khi active / 1 khi không) — về mặt tỉ lệ thì mọi tab active đều ra
// cùng 1 chiều rộng (2/4 hàng) như nhau, nhưng đó là kích thước NGẦM suy ra từ tỉ lệ flex, dễ
// gây cảm giác "không chắc có luôn bằng nhau không". Giờ đo thẳng chiều rộng hàng thật (đơn vị
// px cụ thể) rồi tính ra 1 CON SỐ CỐ ĐỊNH duy nhất cho viên nang active — dùng đúng số đó cho
// dù đang là tab nào, đảm bảo kích thước luôn giống hệt nhau, không phụ thuộc flex ratio nữa.
function TabItem({
  isFocused,
  icon,
  label,
  focusedWidth,
  unfocusedWidth,
  onPress,
}: {
  isFocused: boolean;
  icon: React.ReactNode;
  label: string;
  focusedWidth: number;
  unfocusedWidth: number;
  onPress: () => void;
}) {
  // Width + màu nền gộp chung 1 style, áp thẳng lên Pressable (chính là khối nền teal nhìn
  // thấy) — trước đây width nằm ở 1 View bọc ngoài còn Pressable chỉ "items-center" theo nội
  // dung của nó, nên nền teal thực tế co theo độ dài chữ (label ngắn như "Quản lý" ra nền nhỏ
  // hơn hẳn), dù ô bọc ngoài đã bằng nhau. Set width thẳng lên Pressable thì nền mới thật sự
  // to bằng nhau, chữ ngắn chỉ đơn giản có thêm khoảng trắng 2 bên.
  const pillStyle = useAnimatedStyle(() => ({
    width: withTiming(isFocused ? focusedWidth : unfocusedWidth, {
      duration: DURATION,
      easing: EASING,
    }),
    backgroundColor: withTiming(
      isFocused ? PRIMARY_COLOR : PRIMARY_COLOR_TRANSPARENT,
      { duration: DURATION, easing: EASING },
    ),
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      className="flex-row items-center justify-center rounded-full"
      style={[{ height: PILL_HEIGHT }, pillStyle]}
    >
      {icon}
      {isFocused && (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
        >
          <Body
            className="ml-1.5 font-lato-bold text-white"
            style={{ fontWeight: '900' }}
          >
            {label}
          </Body>
        </Animated.View>
      )}
    </AnimatedPressable>
  );
}

// Đo chiều rộng thật của hàng (onLayout) rồi tính ra 2 con số cố định — focusedWidth (viên
// nang đang chọn) và unfocusedWidth (2 icon còn lại) — dùng chung cho cả 3 tab, thay vì để
// từng tab tự "nở" theo flex ratio riêng lẻ.
export function CustomTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const isDark = useColorScheme() === 'dark';
  const [rowWidth, setRowWidth] = useState(0);
  const totalUnits = state.routes.length + 1; // (n-1) tab x1 phần + 1 tab active x2 phần
  const focusedWidth = (rowWidth * 2) / totalUnits;
  const unfocusedWidth = rowWidth / totalUnits;

  return (
    <View
      className="flex-1 flex-row"
      onLayout={e => setRowWidth(e.nativeEvent.layout.width)}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const color = isFocused
          ? '#ffffff'
          : isDark
          ? '#525252'
          : INACTIVE_COLOR;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TabItem
            key={route.key}
            isFocused={isFocused}
            onPress={onPress}
            focusedWidth={focusedWidth}
            unfocusedWidth={unfocusedWidth}
            label={
              typeof options.title === 'string' ? options.title : route.name
            }
            icon={options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
          />
        );
      })}
    </View>
  );
}
