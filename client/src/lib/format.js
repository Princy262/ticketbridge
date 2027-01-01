export const CATEGORIES = ['Music', 'College Fest', 'Workshop', 'Screening', 'Arts & Culture', 'Sports', 'Other'];

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

// 129900 (paise) -> "₹1,299"
export const formatPrice = (paise) => inr.format((paise ?? 0) / 100);

// "Sat, 14 Feb 2027"
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// "6:00 pm"
export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

// For the small date badge on event cards: { month: "FEB", day: 14 }
export const monthDay = (iso) => {
  const d = new Date(iso);
  return { month: d.toLocaleString('en-IN', { month: 'short' }).toUpperCase(), day: d.getDate() };
};

// Converts a saved date into the format <input type="datetime-local"> needs (in the user's own timezone)
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};