import {
  endOfMonth,
  formatDate,
  monthKey,
  parseDateInput,
  startOfDay,
  startOfMonth,
} from './date';

describe('date utils', () => {
  it('startOfDay bỏ giờ/phút/giây', () => {
    const ts = new Date(2026, 8, 9, 15, 30, 45).getTime();
    const result = new Date(startOfDay(ts));
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getDate()).toBe(9);
  });

  it('startOfMonth/endOfMonth bao trọn cả tháng', () => {
    const from = startOfMonth(2026, 9);
    const to = endOfMonth(2026, 9);
    expect(new Date(from).getDate()).toBe(1);
    expect(new Date(to).getDate()).toBe(30); // tháng 9 có 30 ngày
    expect(from).toBeLessThan(to);
  });

  it('formatDate trả về DD/MM/YYYY có padding', () => {
    const ts = new Date(2026, 0, 5).getTime(); // 5/1/2026
    expect(formatDate(ts)).toBe('05/01/2026');
  });

  it('monthKey trả về dạng YYYYMM', () => {
    expect(monthKey(2026, 9)).toBe(202609);
    expect(monthKey(2026, 12)).toBe(202612);
  });

  describe('parseDateInput', () => {
    it('parse đúng định dạng DD/MM/YYYY', () => {
      const result = parseDateInput('09/09/2026');
      expect(result).not.toBeNull();
      expect(formatDate(result as number)).toBe('09/09/2026');
    });

    it('trả null nếu sai định dạng', () => {
      expect(parseDateInput('2026-09-09')).toBeNull();
      expect(parseDateInput('abc')).toBeNull();
      expect(parseDateInput('')).toBeNull();
    });

    it('trả null nếu ngày không tồn tại (VD 31/02)', () => {
      expect(parseDateInput('31/02/2026')).toBeNull();
    });
  });
});
