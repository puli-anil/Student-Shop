/**
 * Shared formatting helpers & image fallbacks across campus views.
 */
export const FALLBACK_LISTING_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">' +
    '<rect width="800" height="600" fill="#0C1220"/>' +
    '<circle cx="400" cy="250" r="64" fill="#0052FF" fill-opacity="0.2" stroke="#3874FF" stroke-width="3"/>' +
    '<path d="M368 266l24-28 20 22 14-16 26 30h-84z" fill="#CCFF00"/>' +
    '<text x="400" y="365" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Student Shop Listing</text>' +
    '<text x="400" y="398" font-family="Arial,sans-serif" font-size="16" fill="#94A3B8" text-anchor="middle">Verified Campus Item</text>' +
    '</svg>'
  );

export function handleListingImageError(evt) {
  const img = evt?.currentTarget;
  if (!img || img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = FALLBACK_LISTING_IMAGE;
}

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

export function formatCampusTag(campusId) {
  if (!campusId || campusId === 'all-campuses') return 'All Colleges';
  return campusId.split('-')[0].toUpperCase();
}

export function getStatusBadgeClass(status) {
  if (status === 'active') return 'bg-emerald-500/20 text-emerald-300';
  if (status === 'sold') return 'bg-amber-500/20 text-amber-300';
  if (status === 'suspended') return 'bg-red-500/20 text-red-300';
  return 'bg-slate-600/30 text-slate-300';
}
