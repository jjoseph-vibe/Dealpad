export function formatSavedAgo(savedAtMs: number, nowMs: number): string {
  const diff = Math.max(0, nowMs - savedAtMs)
  if (diff < 15_000) return 'Saved just now'
  const mins = Math.floor(diff / 60_000)
  if (mins <= 0) return 'Saved just now'
  if (mins === 1) return 'Saved 1m ago'
  return `Saved ${mins}m ago`
}

