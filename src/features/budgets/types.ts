export type Budget = {
  id: string;
  categoryId: string;
  effectiveMonth: number; // YYYYMM
  limitAmount: number;
  note: string | null;
  createdAt: number;
  updatedAt: number;
};

// Kết quả resolve carry-forward: "hạn mức đang áp dụng cho tháng X" — effectiveMonth ở đây
// là tháng mà giá trị THỰC SỰ được set (có thể là 1 tháng trước đó, không phải tháng X),
// nếu user chưa từng sửa lại trong tháng đang xem.
export type EffectiveBudget = {
  id: string;
  categoryId: string;
  effectiveMonth: number;
  limitAmount: number;
  note: string | null;
};

export type SetBudgetInput = {
  categoryId: string;
  effectiveMonth: number;
  limitAmount: number;
  note?: string | null;
};
