import { db } from './client';

const HAS_SEEN_WELCOME_KEY = 'hasSeenWelcome';
const HOME_CARD_VISIBILITY_KEY = 'homeCardVisibility';

export type HomeCardId = 'today' | 'accounts' | 'recentTransactions' | 'plans';

export type HomeCardVisibility = Record<HomeCardId, boolean>;

export const DEFAULT_HOME_CARD_VISIBILITY: HomeCardVisibility = {
  today: true,
  accounts: true,
  recentTransactions: true,
  plans: true,
};

export async function getHomeCardVisibility(): Promise<HomeCardVisibility> {
  const result = await db.execute(
    'SELECT value FROM app_settings WHERE key = ?',
    [HOME_CARD_VISIBILITY_KEY],
  );
  if (result.rows.length === 0) return DEFAULT_HOME_CARD_VISIBILITY;
  try {
    const saved = JSON.parse(
      result.rows[0].value as string,
    ) as Partial<HomeCardVisibility>;
    return { ...DEFAULT_HOME_CARD_VISIBILITY, ...saved };
  } catch {
    return DEFAULT_HOME_CARD_VISIBILITY;
  }
}

export async function setHomeCardVisibility(
  visibility: HomeCardVisibility,
): Promise<void> {
  await db.execute(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [HOME_CARD_VISIBILITY_KEY, JSON.stringify(visibility)],
  );
}

export async function hasSeenWelcome(): Promise<boolean> {
  const result = await db.execute(
    'SELECT value FROM app_settings WHERE key = ?',
    [HAS_SEEN_WELCOME_KEY],
  );
  return result.rows.length > 0;
}

export async function markWelcomeSeen(): Promise<void> {
  await db.execute(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [HAS_SEEN_WELCOME_KEY, '1'],
  );
}
