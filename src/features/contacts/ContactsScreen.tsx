import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { FeatureScreen } from '@shared/components/FeatureScreen';
import { Body, Caption, Subtitle } from '@shared/components/Typography';
import {
  createContact,
  listContacts,
  type Contact,
} from './api/contactsRepository';

export function ContactsScreen() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setContacts(await listContacts());
    } catch {
      setError('Không thể tải danh sách liên hệ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const canSave = Boolean(name.trim()) && !loading && !saving;

  async function addContact() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const contact = await createContact({ name, phone });
      setContacts(current => [contact, ...current]);
      setName('');
      setPhone('');
    } catch {
      setError('Không thể lưu liên hệ. Hãy thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <FeatureScreen title="Liên hệ">
      <View className="gap-2 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
        <Subtitle>Thêm liên hệ</Subtitle>
        <TextInput
          accessibilityLabel="Tên liên hệ"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-black dark:border-neutral-700 dark:text-white"
          maxLength={80}
          onChangeText={setName}
          placeholder="Tên liên hệ"
          placeholderTextColor="#737373"
          value={name}
        />
        <TextInput
          accessibilityLabel="Số điện thoại"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-black dark:border-neutral-700 dark:text-white"
          keyboardType="phone-pad"
          maxLength={30}
          onChangeText={setPhone}
          placeholder="Số điện thoại (tuỳ chọn)"
          placeholderTextColor="#737373"
          value={phone}
        />
        <Pressable
          accessibilityRole="button"
          className="items-center rounded-lg bg-teal-600 px-4 py-2"
          disabled={!canSave}
          onPress={addContact}
          style={{ opacity: canSave ? 1 : 0.5 }}
        >
          <Body className="font-lato-bold text-white">
            {saving ? 'Đang lưu…' : 'Lưu liên hệ'}
          </Body>
        </Pressable>
      </View>

      {error ? <Body className="text-red-600">{error}</Body> : null}
      {loading ? <ActivityIndicator /> : null}
      {!loading && !error && contacts.length === 0 ? (
        <Caption>Chưa có liên hệ.</Caption>
      ) : null}
      {contacts.map(contact => (
        <View
          key={contact.id}
          className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
        >
          <Body className="font-lato-bold">{contact.name}</Body>
          {contact.phone ? <Caption>{contact.phone}</Caption> : null}
        </View>
      ))}
    </FeatureScreen>
  );
}
