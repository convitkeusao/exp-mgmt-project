import { db } from '@shared/lib/db/client';
import { generateId } from '@shared/lib/db/sqlHelpers';

export type Contact = {
  id: string;
  name: string;
  phone: string | null;
  createdAt: number;
};

export async function listContacts(): Promise<Contact[]> {
  const result = await db.execute(
    'SELECT id, name, phone, createdAt FROM contacts ORDER BY createdAt DESC, id DESC',
  );
  return result.rows as unknown as Contact[];
}

export async function createContact(
  input: Pick<Contact, 'name' | 'phone'>,
): Promise<Contact> {
  const contact: Contact = {
    id: generateId('contact'),
    name: input.name.trim(),
    phone: input.phone?.trim() || null,
    createdAt: Date.now(),
  };

  await db.execute(
    'INSERT INTO contacts (id, name, phone, createdAt) VALUES (?, ?, ?, ?)',
    [contact.id, contact.name, contact.phone, contact.createdAt],
  );
  return contact;
}
