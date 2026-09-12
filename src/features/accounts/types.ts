export type Account = {
  id: string;
  name: string;
  balance: number;
  icon: string;
  color: string;
  note: string | null;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
};

export type AccountRow = {
  id: string;
  name: string;
  balance: number;
  icon: string;
  color: string;
  note: string | null;
  isSystem: number;
  isArchived: number;
  createdAt: number;
  updatedAt: number;
};

export type CreateAccountInput = {
  name: string;
  icon: string;
  color: string;
  note?: string | null;
};

export type UpdateAccountInput = Partial<{
  name: string;
  icon: string;
  color: string;
  balance: number;
  note: string | null;
}>;

// Kết quả deleteAccount: 'deleted' nếu xoá cứng thành công (ví chưa từng có giao dịch nào),
// 'archived' nếu bị FK chặn (đã có transactions tham chiếu) nên tự động ẩn thay vì xoá.
export type DeleteAccountResult = 'deleted' | 'archived';
