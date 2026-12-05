import { open } from '@op-engineering/op-sqlite';
import { SCHEMA_STATEMENTS } from './schema';

export const db = open({
  name: 'qlct.sqlite',
});

export async function initDatabase(): Promise<void> {
  try {
    await db.execute('PRAGMA journal_mode = WAL');
    await db.execute('PRAGMA foreign_keys = ON');
    await db.executeBatch(SCHEMA_STATEMENTS.map(statement => [statement]));
    console.log('Khởi tạo database SQLite thành công!');
  } catch (error) {
    console.error('Lỗi khởi tạo database:', error);
    throw error;
  }
}
