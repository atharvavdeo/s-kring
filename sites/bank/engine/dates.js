// Calendar arithmetic on "YYYY-MM-DD" strings. Everything runs in UTC so that a
// visitor's time zone can never move a deadline by a day.
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const isRealDate = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
export const iso = (y, m, d) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export const parts = date => date.split("-").map(Number);

const toMs = date => { const [y, m, d] = parts(date); return Date.UTC(y, m - 1, d); };
export const fromMs = ms => new Date(ms).toISOString().slice(0, 10);

export const addDays = (date, n) => fromMs(toMs(date) + n * 86400000);
export const daysBetween = (from, to) => Math.round((toMs(to) - toMs(from)) / 86400000);

// One month after 31 January is the last day of February, never 3 March.
export function addMonths(date, n) {
  const [y, m, d] = parts(date);
  const index = y * 12 + (m - 1) + n;
  const year = Math.floor(index / 12), month = index % 12 + 1;
  return iso(year, month, Math.min(d, daysInMonth(year, month)));
}

export function show(date) {
  const [y, m, d] = parts(date);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// Bank working days: not a Sunday, not the second or fourth Saturday, not one of the three national holidays.
// A state's own bank holidays are not in this list, so a real last day can be a little later, never earlier.
const NATIONAL = ["01-26", "08-15", "10-02"];
export function isWorkday(date) {
  const [y, m, d] = parts(date), day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day !== 0 && !(day === 6 && [2, 4].includes(Math.ceil(d / 7))) && !NATIONAL.includes(date.slice(5));
}
export function addWorkdays(date, n) { let at = date; while (n > 0) { at = addDays(at, 1); if (isWorkday(at)) n--; } return at; }

// Today in India, whatever clock the browser uses.
export const todayInIndia = (now = Date.now()) => fromMs(now + 5.5 * 3600000);
