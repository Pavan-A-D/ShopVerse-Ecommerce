const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export function getImageUrl(image) {
  if (!image) return '';
  if (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('data:')) {
    return image;
  }
  return `${BACKEND_URL}${image.startsWith('/') ? image : `/${image}`}`;
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatRating(rating) {
  const num = Number(rating);
  if (Number.isNaN(num)) return '0.0';
  return num.toFixed(1);
}
