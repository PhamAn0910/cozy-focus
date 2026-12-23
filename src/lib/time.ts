/** 1:05:09 or 5:09 */
export function formatClock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return hours > 0 ? `${hours}:${minutes.toString().padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

/** 25m, 1h, 1h 30m */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

/** "45 quiet minutes", "1 quiet hour", "1 h 30 min of quiet" */
export function quietTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} quiet minute${minutes === 1 ? '' : 's'}`;
  if (minutes === 0) return `${hours} quiet hour${hours === 1 ? '' : 's'}`;
  return `${hours} h ${minutes} min of quiet`;
}
