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

// 'archived' nghĩa là nhãn đã được ẩn vì có giao dịch hoặc hạn mức cần giữ lịch sử.
export type DeleteCategoryResult = 'deleted' | 'archived';
