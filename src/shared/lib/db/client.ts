import { open } from '@op-engineering/op-sqlite';
import { SCHEMA_SQL } from './schema';

export const db = open({
  name: 'qlct.sqlite',
});

export async function initDatabase(): Promise<void> {
  try {
    await db.execute(SCHEMA_SQL);
    console.log('Khởi tạo database SQLite thành công!');
  } catch (error) {
    console.error('Lỗi khởi tạo database:', error);
    throw error;
  }
}
