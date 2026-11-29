// Date and number helpers (written by hand so they work the same on every phone)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n) => String(n).padStart(2, '0');

export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const thisMonth = () => localDate().slice(0, 7);

const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const prettyDate = (s) => {
  const d = parseDate(s);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
};

export const prettyMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return `${MONTHS[mo - 1]} ${y}`;
};

export const shiftMonth = (m, n) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export const shiftDate = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return localDate(d);
};

export const memberSince = (iso) => {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// Indian number format: 1,23,456.5
function indian(n, decimals) {
  const neg = n < 0;
  const fixed = Math.abs(Math.round(n * 10 ** decimals) / 10 ** decimals).toFixed(decimals);
  let [int, frac = ''] = fixed.split('.');
  frac = frac.replace(/0+$/, '');
  let last = int.slice(-3);
  let rest = int.slice(0, -3);
  if (rest) last = ',' + last;
  rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (neg ? '-' : '') + rest + last + (frac ? '.' + frac : '');
}

export const money = (n) => '₹' + indian(Number(n || 0), 2);
export const num = (n) => indian(Number(n || 0), 1);
export const isPhone = (p) => /^[6-9]\d{9}$/.test(p);
export const digitsOnly = (s, max) => String(s).replace(/\D/g, '').slice(0, max);
