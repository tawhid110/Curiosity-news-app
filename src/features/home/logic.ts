import { Discovery, ReadingProgress } from '../../shared/types/domain';

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatEditorialDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function getContinueReadingDiscoveries(
  discoveries: Discovery[],
  readingProgress: Record<string, ReadingProgress>,
  limit = 3,
): { discovery: Discovery; progress: ReadingProgress }[] {
  const byId = new Map(discoveries.map((d) => [d.id, d]));
  return Object.values(readingProgress)
    .filter((p) => !p.completed && p.scrollPercent > 0 && byId.has(p.discoveryId))
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))
    .slice(0, limit)
    .map((progress) => ({
      discovery: byId.get(progress.discoveryId)!,
      progress,
    }));
}

export function getTodayCompletedCount(
  readingProgress: Record<string, ReadingProgress>,
  todayKey: string,
): number {
  return Object.values(readingProgress).filter(
    (p) => p.completed && p.completedAt?.startsWith(todayKey),
  ).length;
}
