import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { EMPTY_SVG_XML } from '@assets/imgs/emptySvg';
import { Body, Caption, Title } from '@shared/components/Typography';
import { markWelcomeSeen } from '@shared/lib/db/appSettingsRepository';

type WelcomeScreenProps = {
  onDone: () => void;
};

export function WelcomeScreen({ onDone }: WelcomeScreenProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleStart = async () => {
    setSubmitting(true);
    try {
      await markWelcomeSeen();
    } finally {
      onDone();
    }
  };

  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-white px-8 dark:bg-black">
      <SvgXml xml={EMPTY_SVG_XML} width={240} height={240} />

      <Title className="mt-6 text-center">Chào mừng đến với qlct</Title>
      <Body className="mt-2 text-center text-neutral-500 dark:text-neutral-400">
        Quản lý chi tiêu cá nhân đơn giản, hoạt động hoàn toàn offline — không
        cần đăng nhập, không cần internet.
      </Body>

      <View className="mt-8 w-full gap-2">
        <Caption className="text-center">
          Ghi giao dịch nhanh, theo dõi ví tiền, đặt hạn mức chi tiêu và các
          khoản vay/cho vay của bạn.
        </Caption>
      </View>

      <Pressable
        className="mt-8 w-full items-center rounded-lg bg-teal-600 py-3"
        onPress={handleStart}
        disabled={submitting}
      >
        <Body className="font-lato-bold text-white">
          {submitting ? 'Đang chuẩn bị...' : 'Bắt đầu'}
        </Body>
      </Pressable>
    </SafeAreaView>
  );
}
