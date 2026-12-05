// Parser offline, rule-based — KHÔNG gọi AI/network gì cả. Nhận 1 câu ngắn (VD "ăn hết
// 500k") + danh sách category đang có, trả về 1 bản nháp giao dịch để đổ sẵn vào form tạo
// giao dịch cho user xem lại/sửa trước khi lưu — không tự động lưu thẳng xuống DB.
import type { Category } from '@features/categories/types';
import type { TransactionType } from '../types';

export type ParsedQuickEntry = {
  type: TransactionType;
  amount: number | null;
  categoryId: string | null;
  note: string;
};

// Có 1 trong các từ này thì coi là khoản THU — mặc định mọi câu khác là CHI, vì ghi nhanh
// hàng ngày chủ yếu là chi tiêu, thu nhập là trường hợp cần khai báo rõ hơn.
const INCOME_KEYWORDS = [
  'lương',
  'thưởng',
  'được thưởng',
  'nhận được',
  'thu nhập',
  'bán được',
  'hoàn tiền',
  'được cho',
  'được tặng',
];

// Từ khoá -> categoryId, khớp theo 21 nhãn mặc định đã seed trong schema.ts (không tính
// 'warning' — nhãn hệ thống, không cho user tự gán). Đây là lớp fallback khi câu gõ không
// chứa nguyên văn tên nhãn (VD gõ "ăn" chứ không gõ "ăn uống") — xem thêm lớp match theo tên
// nhãn thật (dynamic, hoạt động cả với nhãn user tự tạo) ở matchCategory() bên dưới.
const CATEGORY_KEYWORDS: { categoryId: string; keywords: string[] }[] = [
  {
    categoryId: 'ess_food',
    keywords: [
      'ăn sáng',
      'ăn trưa',
      'ăn tối',
      'đi chợ',
      'siêu thị',
      'cơm',
      'ăn',
    ],
  },
  {
    categoryId: 'ess_housing',
    keywords: ['tiền nhà', 'tiền trọ', 'thuê nhà', 'thuê phòng'],
  },
  {
    categoryId: 'ess_bill',
    keywords: [
      'tiền điện',
      'tiền nước',
      'internet',
      'wifi',
      '4g',
      'hoá đơn',
      'hóa đơn',
    ],
  },
  {
    categoryId: 'ess_transport',
    keywords: ['xăng', 'grab', 'taxi', 'vé xe', 'gửi xe', 'sửa xe'],
  },
  {
    categoryId: 'ess_household',
    keywords: ['bột giặt', 'giấy vệ sinh', 'đồ gia dụng'],
  },
  {
    categoryId: 'ess_health',
    keywords: ['thuốc', 'khám bệnh', 'nha khoa', 'bệnh viện'],
  },
  {
    categoryId: 'gro_course',
    keywords: ['học phí', 'khoá học', 'khóa học', 'học tiếng'],
  },
  { categoryId: 'gro_book', keywords: ['sách', 'ebook'] },
  { categoryId: 'gro_sport', keywords: ['gym', 'yoga', 'bơi'] },
  { categoryId: 'gro_tool', keywords: ['chatgpt', 'notion', 'phần mềm'] },
  { categoryId: 'lif_coffee', keywords: ['cà phê', 'cafe', 'trà sữa'] },
  {
    categoryId: 'lif_eatout',
    keywords: ['ăn hàng', 'lẩu', 'nướng', 'ăn vặt', 'nhà hàng'],
  },
  { categoryId: 'lif_fashion', keywords: ['quần áo', 'giày', 'phụ kiện'] },
  {
    categoryId: 'lif_beauty',
    keywords: ['cắt tóc', 'skincare', 'mỹ phẩm', 'spa'],
  },
  {
    categoryId: 'lif_entertainment',
    keywords: ['xem phim', 'rạp', 'game', 'netflix', 'concert'],
  },
  {
    categoryId: 'lif_travel',
    keywords: ['du lịch', 'vé máy bay', 'khách sạn'],
  },
  {
    categoryId: 'lif_social',
    keywords: ['mừng cưới', 'sinh nhật', 'quà tặng'],
  },
  { categoryId: 'sav_emergency', keywords: ['dự phòng', 'khẩn cấp'] },
  { categoryId: 'sav_invest', keywords: ['chứng khoán', 'vàng', 'đầu tư'] },
  { categoryId: 'sav_goal', keywords: ['để dành'] },
  { categoryId: 'sav_insurance', keywords: ['bảo hiểm'] },
];

const AMOUNT_UNIT_MULTIPLIER: { pattern: RegExp; multiplier: number }[] = [
  { pattern: /^(k|nghìn|ngàn)$/i, multiplier: 1_000 },
  { pattern: /^(tr|triệu|củ)$/i, multiplier: 1_000_000 },
  { pattern: /^(đồng|đ)$/i, multiplier: 1 },
];

function resolveMultiplier(unit: string | undefined): number {
  if (!unit) return 1;
  const match = AMOUNT_UNIT_MULTIPLIER.find(u => u.pattern.test(unit));
  return match?.multiplier ?? 1;
}

function parseAmount(text: string): number | null {
  const regex = /(\d+(?:[.,]\d+)*)(?:\s*(k|nghìn|ngàn|tr|triệu|củ|đồng|đ))?/gi;
  const matches = [...text.matchAll(regex)];
  if (matches.length === 0) return null;

  const withUnit = matches.filter(m => m[2]);
  const candidates = withUnit.length > 0 ? withUnit : matches;
  const last = candidates[candidates.length - 1];

  const rawNumber = last[1];
  const isThousandsGrouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber);
  const numberPart = isThousandsGrouped
    ? Number(rawNumber.replace(/[.,]/g, ''))
    : Number(rawNumber.replace(',', '.'));
  if (Number.isNaN(numberPart)) return null;

  const amount = Math.round(numberPart * resolveMultiplier(last[2]));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

// So khớp "nguyên từ/cụm từ", không phải chuỗi con thô — tránh lỗi kiểu "ăn" khớp nhầm vào
// giữa chữ "xăng" (x-ăn-g). Coi là khớp khi ký tự ngay trước/sau keyword không phải chữ cái
// (đầu chuỗi, cuối chuỗi, khoảng trắng, dấu câu... đều tính là ranh giới hợp lệ).
function containsWord(text: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'iu');
  return regex.test(text);
}

function detectType(text: string): TransactionType {
  const hasIncomeKeyword = INCOME_KEYWORDS.some(k => containsWord(text, k));
  return hasIncomeKeyword ? 'in' : 'out';
}

function matchCategory(text: string, categories: Category[]): string | null {
  // Lớp 1: khớp trực tiếp theo tên nhãn thật đang có (kể cả nhãn user tự tạo) — nếu câu gõ
  // chứa nguyên tên nhãn (VD nhãn tên "Xem phim" và câu có chữ "xem phim").
  const byName = categories.find(
    c => !c.isSystem && containsWord(text, c.name.toLowerCase()),
  );
  if (byName) return byName.id;

  // Lớp 2: fallback theo từ khoá gợi ý cho 21 nhãn mặc định (chỉ tính nếu nhãn đó vẫn còn
  // tồn tại trong danh sách truyền vào — phòng trường hợp user đã xoá/archive nó). Ưu tiên
  // từ khoá DÀI/cụ thể hơn trước (VD "ăn hàng" phải thắng "ăn" chung chung), nên gộp hết
  // rồi sắp theo độ dài giảm dần thay vì duyệt tuần tự theo từng category.
  const liveCategoryIds = new Set(categories.map(c => c.id));
  const flatKeywords = CATEGORY_KEYWORDS.filter(entry =>
    liveCategoryIds.has(entry.categoryId),
  )
    .flatMap(entry =>
      entry.keywords.map(keyword => ({
        categoryId: entry.categoryId,
        keyword,
      })),
    )
    .sort((a, b) => b.keyword.length - a.keyword.length);

  const match = flatKeywords.find(entry => containsWord(text, entry.keyword));
  return match?.categoryId ?? null;
}

export function parseQuickEntry(
  rawText: string,
  categories: Category[],
): ParsedQuickEntry {
  const text = rawText.trim().toLowerCase();

  return {
    type: detectType(text),
    amount: parseAmount(text),
    categoryId: matchCategory(text, categories),
    note: rawText.trim(),
  };
}
