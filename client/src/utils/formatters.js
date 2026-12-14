export const PRODUCT_CATEGORIES = [
  'Arduino',
  'Sensors',
  'Resistors',
  'Development Boards',
  'Microcontrollers',
  'Actuators',
  'Power Modules',
  'Displays',
  'Breadboards',
  'Cables & Connectors',
  'Tools',
  'Other',
];

export const PRODUCT_CONDITIONS = ['Excellent', 'Good', 'Fair'];
export const PRODUCT_STATUSES = ['Available', 'Reserved', 'Sold'];

/**
 * Formats numeric price cleanly for display.
 */
export function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

/**
 * Formats carbon footprint estimates with explicit unit.
 */
export function formatCarbon(value, unit = 'kgCO2e') {
  const num = Number(value);
  if (!Number.isFinite(num)) return `0 ${unit}`;
  return `${num.toFixed(2)} ${unit}`;
}

/**
 * Calculates percentage discount when originalPrice > price.
 */
export function getDiscountPercent(price, originalPrice) {
  const p = Number(price);
  const orig = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(orig) || orig <= p || orig <= 0) {
    return null;
  }
  return Math.round(((orig - p) / orig) * 100);
}

/**
 * Formats an ISO date string into a readable short date.
 */
export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
