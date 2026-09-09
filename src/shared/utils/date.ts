export function startOfDay(timestamp: number): number {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
}

export function endOfMonth(year: number, month: number): number {
  return new Date(year, month, 0, 23, 59, 59, 999).getTime();
}

export function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
}

export function formatMonthYear(year: number, month: number): string {
  return `Tháng ${month}/${year}`;
}

// Dạng YYYYMM dùng cho budgets.effectiveMonth (VD tháng 9/2026 = 202609).
export function monthKey(year: number, month: number): number {
  return year * 100 + month;
}

// Parse "DD/MM/YYYY" thành timestamp đầu ngày (local time). Trả null nếu sai định dạng
// hoặc không phải ngày hợp lệ (VD 31/02).
export function parseDateInput(text: string): number | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const d = new Date(year, month - 1, day, 0, 0, 0, 0);

  const isValid =
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day;
  return isValid ? d.getTime() : null;
}
