export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

// Parse text nhập số tiền, cho phép gõ dấu chấm/phẩy ngăn cách hàng nghìn (VD "1.000.000")
// bằng cách bỏ hết ký tự không phải chữ số trước khi parse. Trả null nếu rỗng hoặc không hợp
// lệ — nơi gọi tự quyết định null nghĩa là "chưa nhập" hay "lỗi" tuỳ ngữ cảnh (số tiền bắt
// buộc hay không).
export function parseAmountInput(text: string): number | null {
  const digitsOnly = text.replace(/[^0-9]/g, '');
  if (digitsOnly === '') return null;
  const value = Number(digitsOnly);
  return Number.isNaN(value) ? null : value;
}
