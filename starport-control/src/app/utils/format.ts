// Number formatting utilities for HUD display.
// These keep raw floats out of templates and ensure consistent rendering.

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  // Show one decimal for small numbers to avoid jumpiness as they tick up
  return n.toFixed(n < 10 ? 1 : 0);
}

export function formatCredits(n: number): string {
  return formatNumber(n) + ' CR';
}
