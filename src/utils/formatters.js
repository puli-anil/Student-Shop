/**
 * Shared formatting helpers for timestamps and prices across campus views.
 */
export function formatTimeAgo(value) {
  if (!value) return 'Just now';
  // Keep pre-formatted seed labels such as "2 hours ago" or "Yesterday"
  if (typeof value === 'string' && !/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return value;
  }

  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return String(value);

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatPrice(price, priceLabel) {
  if (priceLabel) return priceLabel;
  const num = Number(price) || 0;
  return num > 0 ? `₹ ${num.toLocaleString('en-IN')}` : 'Free / Contact';
}
