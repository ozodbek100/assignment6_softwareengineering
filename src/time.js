const MS_PER_HOUR = 3600000;

/**
 * Whole hours elapsed between two timestamps, never negative.
 * Returns NaN when either timestamp cannot be parsed.
 */
export function hoursSince(createdAt, nowText) {
  const created = new Date(createdAt);
  const now = new Date(nowText);

  if (Number.isNaN(created.getTime()) || Number.isNaN(now.getTime())) {
    return Number.NaN;
  }

  return Math.max(0, Math.floor((now.getTime() - created.getTime()) / MS_PER_HOUR));
}
