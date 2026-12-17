export function localDay(now: Date) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  end.setHours(0, 0, 0, 0);
  return {
    query: new URLSearchParams({ start: start.toISOString(), end: end.toISOString() }),
    start: start.getTime(),
    midnight: end.getTime(),
  };
}
