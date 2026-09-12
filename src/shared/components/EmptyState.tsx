import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { EMPTY_SVG_XML } from '@assets/imgs/emptySvg';
import { Body, Caption } from './Typography';

type EmptyStateProps = {
  title?: string;
  description?: string;
  size?: number;
  // Dùng khi nhúng vào trong 1 card nhỏ (VD: Dashboard) thay vì chiếm cả màn hình —
  // giảm padding để không đẩy card cao quá, tránh đè lên FAB hoặc nội dung khác.
  compact?: boolean;
};

export function EmptyState({
  title,
  description,
  size,
  compact = false,
}: EmptyStateProps) {
  return (
    <View
      className={compact ? 'items-center px-4 py-3' : 'items-center px-6 py-10'}
    >
      <SvgXml
        xml={EMPTY_SVG_XML}
        width={size ?? (compact ? 72 : 160)}
        height={size ?? (compact ? 72 : 160)}
      />
      {title ? (
        <Body className="mt-3 text-center font-lato-bold">{title}</Body>
      ) : null}
      {description ? (
        <Caption className="mt-1 text-center">{description}</Caption>
      ) : null}
    </View>
  );
}
