import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { formatDateTime, formatMessageTime, formatRelativeTime } from './format';

describe('format utils', () => {
  it('returns empty string for nullish values', () => {
    expect(formatRelativeTime(null)).toBe('');
    expect(formatMessageTime(undefined)).toBe('');
    expect(formatDateTime('')).toBe('');
  });

  it('formats relative times in Vietnamese', () => {
    expect(formatRelativeTime(dayjs().toDate())).toBe('Vừa xong');
    expect(formatRelativeTime(dayjs().subtract(15, 'minute').toDate())).toBe('15 phút trước');
    expect(formatRelativeTime(dayjs().subtract(3, 'hour').toDate())).toBe('3 giờ trước');
    expect(formatRelativeTime(dayjs().subtract(2, 'day').toDate())).toBe('2 ngày trước');

    const older = dayjs('2026-01-15T10:30:00').toDate();
    expect(formatRelativeTime(older)).toBe('15/01/2026');
  });

  it('formats message time and full date time', () => {
    const sample = dayjs('2026-05-12T14:20:00').toDate();
    expect(formatMessageTime(sample)).toBe('14:20');
    expect(formatDateTime(sample)).toBe('14:20 - 12/05/2026');
  });
});
