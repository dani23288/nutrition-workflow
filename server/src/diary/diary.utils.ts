import { minDayMs, maxDayMs } from './diary.consts';

export function isLocalDay({ start, end }: { start: string; end: string }) {
  const duration = Date.parse(end) - Date.parse(start);
  return duration >= minDayMs && duration <= maxDayMs;
}

export function utcDay(date: Date) {
  return date.toISOString().slice(0, 10);
}
