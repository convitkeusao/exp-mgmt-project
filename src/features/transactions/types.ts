export type TransactionType = 'in' | 'out';

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  accountName: string | null;
  categoryId: string | null;
  note: string;
  date: number;
  createdAt: number;
  sourceRefType: 'plan' | null;
  sourceRefId: string | null;
};

export type TransactionRow = {
  id: string;
  type: string;
  amount: number;
  accountId: string;
  accountName: string | null;
  categoryId: string | null;
  note: string;
  date: number;
  createdAt: number;
  sourceRefType: string | null;
  sourceRefId: string | null;
};

// Không cho set sourceRefType/sourceRefId ở form nhập tay — 2 cột đó chỉ dành cho giao dịch
// hệ thống tự sinh (VD từ module `plans` sau này), không phải thứ user tự chọn khi ghi chép.
export type CreateTransactionInput = {
  type: TransactionType;
  amount: number;
  accountId: string;
  categoryId?: string | null;
  note?: string;
  date: number;
};

// Cho sửa cả `accountId`/`type`/`amount` — updateTransaction() tự đảo hiệu ứng số dư cũ (trên
// ví cũ) và áp lại hiệu ứng mới (trên ví mới, có thể là cùng 1 ví hoặc khác), nên đổi ví hay
// chỉ đổi số tiền đều xử lý thống nhất bằng 1 logic, không cần tách riêng.
export type UpdateTransactionInput = Partial<{
  type: TransactionType;
  amount: number;
  accountId: string;
  categoryId: string | null;
  note: string;
  date: number;
}>;

export type DateRange = {
  from: number;
  to: number;
};
