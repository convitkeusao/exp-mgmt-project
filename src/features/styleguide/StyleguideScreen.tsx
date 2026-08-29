import { useNavigation } from '@react-navigation/native';
import { Pressable, ScrollView, View } from 'react-native';
import {
  Body,
  Caption,
  Mono,
  Subtitle,
  Title,
} from '@shared/components/Typography';

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View className="mb-8">
      <Caption className="mb-3 uppercase tracking-wide">{label}</Caption>
      {children}
    </View>
  );
}

function Swatch({ className, label }: { className: string; label: string }) {
  return (
    <View className="items-center">
      <View className={`h-12 w-12 rounded-lg ${className}`} />
      <Caption className="mt-1">{label}</Caption>
    </View>
  );
}

export function StyleguideScreen() {
  const navigation = useNavigation();

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-black"
      contentContainerClassName="px-5 pb-16 pt-6"
    >
      <Pressable
        onPress={() => navigation.goBack()}
        className="mb-6 self-start"
      >
        <Body className="font-lato-bold text-blue-600 dark:text-blue-400">
          ← Back
        </Body>
      </Pressable>

      <Title className="mb-8">Styleguide</Title>

      {/* Typography convention */}
      <Section label="Typography — Title / Subtitle / Body">
        <Title>Title — Poppins SemiBold</Title>
        <Subtitle className="mt-2">Subtitle — Poppins Medium</Subtitle>
        <Body className="mt-2">
          Body — Lato Regular. Đây là chữ thường dùng cho nội dung chính, đoạn
          văn, mô tả... Lorem ipsum dolor sit amet consectetur.
        </Body>
        <Caption className="mt-2">
          Caption — Lato Regular, nhỏ và mờ hơn
        </Caption>
        <Mono className="mt-2">Mono — IBM Plex Mono (code, số liệu)</Mono>
      </Section>

      {/* Raw font weights */}
      <Section label="Font weights">
        <Body className="font-poppins-regular text-lg">Poppins Regular</Body>
        <Body className="font-poppins-medium text-lg">Poppins Medium</Body>
        <Body className="font-poppins-semibold text-lg">Poppins SemiBold</Body>
        <Body className="font-poppins-bold text-lg">Poppins Bold</Body>
        <Body className="font-lato-regular mt-2 text-lg">Lato Regular</Body>
        <Body className="font-lato-bold text-lg">Lato Bold</Body>
        <Body className="font-mono-regular mt-2 text-lg">
          IBM Plex Mono Regular
        </Body>
        <Body className="font-mono-medium text-lg">IBM Plex Mono Medium</Body>
      </Section>

      {/* Color swatches */}
      <Section label="Colors">
        <View className="flex-row gap-4">
          <Swatch className="bg-neutral-900 dark:bg-white" label="neutral" />
          <Swatch className="bg-blue-600" label="blue" />
          <Swatch className="bg-emerald-600" label="emerald" />
          <Swatch className="bg-amber-500" label="amber" />
          <Swatch className="bg-red-600" label="red" />
        </View>
      </Section>

      {/* Buttons */}
      <Section label="Buttons">
        <View className="gap-3">
          <Pressable className="items-center rounded-xl bg-neutral-900 py-3 active:opacity-80 dark:bg-white">
            <Body className="font-lato-bold text-white dark:text-black">
              Primary
            </Body>
          </Pressable>
          <Pressable className="items-center rounded-xl border border-neutral-300 py-3 active:opacity-60 dark:border-neutral-700">
            <Body className="font-lato-bold">Secondary</Body>
          </Pressable>
          <Pressable className="items-center rounded-xl bg-red-600 py-3 active:opacity-80">
            <Body className="font-lato-bold text-white">Destructive</Body>
          </Pressable>
        </View>
      </Section>

      {/* Card + badge */}
      <Section label="Card & Badge">
        <View className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <View className="mb-2 flex-row items-center justify-between">
            <Subtitle>Card title</Subtitle>
            <View className="rounded-full bg-emerald-100 px-2 py-0.5 dark:bg-emerald-900">
              <Caption className="text-emerald-700 dark:text-emerald-300">
                New
              </Caption>
            </View>
          </View>
          <Body>
            Card dùng để nhóm nội dung liên quan, bo góc + border + nền phụ.
          </Body>
        </View>
      </Section>

      {/* Spacing scale */}
      <Section label="Spacing scale">
        <View className="gap-2">
          {[1, 2, 3, 4, 6, 8].map(n => (
            <View key={n} className="flex-row items-center gap-3">
              <Caption className="w-6">{n}</Caption>
              <View className={`h-3 bg-blue-500`} style={{ width: n * 8 }} />
            </View>
          ))}
        </View>
      </Section>
    </ScrollView>
  );
}
