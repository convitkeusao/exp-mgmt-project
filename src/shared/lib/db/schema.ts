export const SCHEMA_STATEMENTS = [
  // Bảng key-value nhỏ cho các cờ trạng thái của app (VD: đã xem màn welcome chưa),
  // không cần model riêng vì chỉ là vài cờ đơn giản.
  `CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
    );`,

  `CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 50),
        nameLower TEXT NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        note TEXT,
        isSystem INTEGER NOT NULL DEFAULT 0,
        isArchived INTEGER NOT NULL DEFAULT 0,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
    );`,

  // SQLite "COLLATE NOCASE" chỉ chuẩn hoá chữ ASCII (a-z), KHÔNG xử lý chữ có dấu tiếng
  // Việt (VD "Ví" vs "VÍ" không bị coi là trùng nếu dùng NOCASE). Nên tự chuẩn hoá chữ
  // thường bằng JS (.toLowerCase() xử lý Unicode đúng) ở tầng repository, lưu vào cột
  // nameLower riêng, rồi đánh UNIQUE trên cột đó thay vì dùng COLLATE NOCASE trên 'name'.
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_name_unique
    ON accounts(nameLower)
    WHERE isArchived = 0;`,

  `CREATE TRIGGER IF NOT EXISTS trg_accounts_block_rename
    BEFORE UPDATE OF name, nameLower ON accounts
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_accounts_block_delete
    BEFORE DELETE ON accounts
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `INSERT OR IGNORE INTO accounts (id, name, nameLower, balance, icon, color, isSystem, createdAt, updatedAt) VALUES
    ('cash', 'Tiền mặt', 'tiền mặt', 0, 'wallet', '#16A34A', 1, strftime('%s','now')*1000, strftime('%s','now')*1000);`,

  `CREATE TABLE IF NOT EXISTS category_groups (
        id TEXT PRIMARY KEY NOT NULL CHECK (id IN ('ess', 'gro', 'lif', 'sav')),
        name TEXT NOT NULL,
        sortOrder INTEGER NOT NULL DEFAULT 0,
        isSystem INTEGER NOT NULL DEFAULT 0
    );`,

  `CREATE TRIGGER IF NOT EXISTS trg_category_groups_block_update
    BEFORE UPDATE ON category_groups
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_category_groups_block_delete
    BEFORE DELETE ON category_groups
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `INSERT OR IGNORE INTO category_groups (id, name, sortOrder, isSystem) VALUES
    ('ess', 'Nhu cầu thiết yếu', 1, 0),
    ('gro', 'Học tập & Bản thân', 2, 0),
    ('lif', 'Sở thích & Hưởng thụ', 3, 0),
    ('sav', 'Tích lũy & Dự phòng', 4, 0);`,

  `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT NOT NULL CHECK (groupId IN ('ess', 'gro', 'lif', 'sav')),
        name TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        isSystem INTEGER NOT NULL DEFAULT 0,
        isArchived INTEGER NOT NULL DEFAULT 0,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
    );`,
  `CREATE INDEX IF NOT EXISTS idx_categories_groupId ON categories(groupId);`,

  `CREATE TRIGGER IF NOT EXISTS trg_categories_block_update
    BEFORE UPDATE ON categories
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_categories_block_delete
    BEFORE DELETE ON categories
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `INSERT OR IGNORE INTO categories (id, groupId, name, icon, color, isSystem, createdAt, updatedAt) VALUES
    ('ess_food', 'ess', 'Ăn uống', 'utensils', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('ess_housing', 'ess', 'Nhà ở', 'home', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('ess_bill', 'ess', 'Hóa đơn', 'receipt', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('ess_transport', 'ess', 'Đi lại', 'car', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('ess_household', 'ess', 'Gia dụng', 'shopping-basket', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('ess_health', 'ess', 'Y tế', 'heart-pulse', '#F97316', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('gro_course', 'gro', 'Khóa học', 'graduation-cap', '#3B82F6', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('gro_book', 'gro', 'Sách vở', 'book-open', '#3B82F6', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('gro_sport', 'gro', 'Thể thao', 'dumbbell', '#3B82F6', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('gro_tool', 'gro', 'Công cụ', 'wrench', '#3B82F6', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_coffee', 'lif', 'Cà phê', 'coffee', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_eatout', 'lif', 'Ăn hàng', 'utensils-crossed', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_fashion', 'lif', 'Thời trang', 'shirt', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_beauty', 'lif', 'Làm đẹp', 'sparkles', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_entertainment', 'lif', 'Giải trí', 'clapperboard', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_travel', 'lif', 'Du lịch', 'plane', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('lif_social', 'lif', 'Xã giao', 'gift', '#EC4899', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('sav_emergency', 'sav', 'Khẩn cấp', 'shield-alert', '#22C55E', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('sav_invest', 'sav', 'Đầu tư', 'trending-up', '#22C55E', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('sav_goal', 'sav', 'Mục tiêu', 'target', '#22C55E', 1, strftime('%s','now')*1000, strftime('%s','now')*1000),
    ('sav_insurance', 'sav', 'Bảo hiểm', 'shield-check', '#22C55E', 1, strftime('%s','now')*1000, strftime('%s','now')*1000);`,

  `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('in', 'out')),
        amount INTEGER NOT NULL CHECK (amount > 0),
        accountId TEXT NOT NULL,
        categoryId TEXT,
        note TEXT NOT NULL DEFAULT '',
        date INTEGER NOT NULL,
        createdAt INTEGER NOT NULL,
        sourceRefType TEXT CHECK (sourceRefType IS NULL OR sourceRefType IN ('plan')),
        sourceRefId TEXT,
        CHECK ((sourceRefType IS NULL) = (sourceRefId IS NULL)),
        FOREIGN KEY (accountId) REFERENCES accounts(id),
        FOREIGN KEY (categoryId) REFERENCES categories(id)
    );`,

  `CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_accountId ON transactions(accountId);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_categoryId ON transactions(categoryId);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_sourceRef ON transactions(sourceRefType, sourceRefId);`,

  `CREATE TABLE IF NOT EXISTS budgets (
        id TEXT PRIMARY KEY NOT NULL,
        categoryId TEXT NOT NULL,
        effectiveMonth INTEGER NOT NULL,
        limitAmount INTEGER NOT NULL CHECK (limitAmount > 0),
        note TEXT,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL,
        UNIQUE (categoryId, effectiveMonth),
        FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE CASCADE
    );`,
  `CREATE INDEX IF NOT EXISTS idx_budgets_categoryId ON budgets(categoryId);`,
  `CREATE INDEX IF NOT EXISTS idx_budgets_effectiveMonth ON budgets(effectiveMonth);`,

  `CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
        phone TEXT,
        createdAt INTEGER NOT NULL
    );`,

  `CREATE TABLE IF NOT EXISTS plans (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('borrow', 'lend', 'saving')),
        name TEXT NOT NULL,
        amount INTEGER,
        note TEXT,
        startDate INTEGER NOT NULL,
        dueDate INTEGER,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'done', 'cancelled')),
        hasReminder INTEGER NOT NULL DEFAULT 0,
        reminderNotificationId TEXT,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL,
        CHECK (type = 'saving' OR amount IS NOT NULL),
        CHECK (amount IS NULL OR amount > 0),
        CHECK (dueDate IS NULL OR dueDate >= startDate),
        CHECK (hasReminder = 1 OR reminderNotificationId IS NULL)
    );`,
  `CREATE INDEX IF NOT EXISTS idx_plans_type ON plans(type);`,
  `CREATE INDEX IF NOT EXISTS idx_plans_status ON plans(status);`,
  `CREATE INDEX IF NOT EXISTS idx_plans_dueDate ON plans(dueDate);`,

  // Di trú cho máy đã cài từ trước khi bỏ nhóm/nhãn hệ thống "Cảnh báo" (id 'sys'/'warning') —
  // thay bằng hệ thống thông báo riêng (notificationsRepository). Phải chạy sau khi mọi bảng
  // đã tồn tại, và tạm bỏ trigger chặn xoá vì các row này có isSystem=1. Trên máy cài mới hoàn
  // toàn, seed ở trên không còn 'sys'/'warning' nữa nên các lệnh dưới đều là no-op.
  `DROP TRIGGER IF EXISTS trg_category_groups_block_update;`,
  `DROP TRIGGER IF EXISTS trg_category_groups_block_delete;`,
  `DROP TRIGGER IF EXISTS trg_categories_block_update;`,
  `DROP TRIGGER IF EXISTS trg_categories_block_delete;`,
  `UPDATE transactions SET categoryId = NULL WHERE categoryId = 'warning';`,
  `DELETE FROM budgets WHERE categoryId = 'warning';`,
  `DELETE FROM categories WHERE groupId = 'sys' OR id = 'warning';`,
  `DELETE FROM category_groups WHERE id = 'sys';`,

  `CREATE TRIGGER IF NOT EXISTS trg_category_groups_block_update
    BEFORE UPDATE ON category_groups
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_category_groups_block_delete
    BEFORE DELETE ON category_groups
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_categories_block_update
    BEFORE UPDATE ON categories
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,

  `CREATE TRIGGER IF NOT EXISTS trg_categories_block_delete
    BEFORE DELETE ON categories
    WHEN OLD.isSystem = 1
    BEGIN
        SELECT RAISE(IGNORE);
    END;`,
];
