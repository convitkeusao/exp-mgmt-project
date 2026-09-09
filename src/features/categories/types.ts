export type CategoryGroup = {
  id: string;
  name: string;
  sortOrder: number;
  isSystem: boolean;
};

export type CategoryGroupRow = {
  id: string;
  name: string;
  sortOrder: number;
  isSystem: number;
};

export type Category = {
  id: string;
  groupId: string;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
};

export type CategoryRow = {
  id: string;
  groupId: string;
  name: string;
  icon: string;
  color: string;
  isSystem: number;
  isArchived: number;
  createdAt: number;
  updatedAt: number;
};

export type CreateCategoryInput = {
  groupId: string;
  name: string;
  icon: string;
  color: string;
};

export type UpdateCategoryInput = Partial<{
  groupId: string;
  name: string;
  icon: string;
  color: string;
}>;

// Kết quả deleteCategory: 'deleted' nếu xoá cứng thành công (nhãn chưa từng được dùng),
// 'archived' nếu bị FK chặn (đã có transactions/budgets tham chiếu) nên tự động ẩn thay vì xoá.
export type DeleteCategoryResult = 'deleted' | 'archived';
