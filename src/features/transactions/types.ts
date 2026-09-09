export type TransactionType = 'in' | 'out';

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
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
  categoryId?: string | null;
  note?: string;
  date: number;
};

export type UpdateTransactionInput = Partial<{
  type: TransactionType;
  amount: number;
  categoryId: string | null;
  note: string;
  date: number;
}>;

export type DateRange = {
  from: number;
  to: number;
};
