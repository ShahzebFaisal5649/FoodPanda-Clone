// Opening hours and order-ahead slots. Every Zestrun city is on Pakistan time (UTC+5, no daylight saving).
// `hours` is null (always open) or seven entries, Sunday first: [openMinute, closeMinute] or null for a day off.
// A closing time earlier than the opening time runs past midnight.
export const PKT = 5 * 60 * 60 * 1000;
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SLOT_MINUTES = 30;
export const AHEAD_DAYS = 3;

const local = (time) => {
  const d = new Date(time + PKT);
  return { day: d.getUTCDay(), minute: d.getUTCHours() * 60 + d.getUTCMinutes() };
};

export function isOpenAt(hours, time = Date.now()) {
  if (!hours) return true;
  const { day, minute } = local(time);
  const today = hours[day];
  if (today && (today[0] < today[1] ? minute >= today[0] && minute < today[1] : minute >= today[0])) return true;
  const before = hours[(day + 6) % 7];
  return !!before && before[0] > before[1] && minute < before[1];
}

/** The first and last moments an order can be placed for, measured from now. */
export const aheadWindow = (now, leadMins) => [now + (leadMins + 15) * 60000, now + AHEAD_DAYS * 86400000];

export function isSlot(hours, time, now, leadMins) {
  const [from, to] = aheadWindow(now, leadMins);
  return Number.isFinite(time) && time % (SLOT_MINUTES * 60000) === 0 && time >= from && time <= to && isOpenAt(hours, time);
}

export function slots(hours, now = Date.now(), leadMins = 30) {
  const step = SLOT_MINUTES * 60000;
  const [from, to] = aheadWindow(now, leadMins);
  const list = [];
  for (let t = Math.ceil(from / step) * step; t <= to; t += step) if (isOpenAt(hours, t)) list.push(t);
  return list;
}

export const clock = (minute) => `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export function todayLabel(hours, now = Date.now()) {
  if (!hours) return 'Open all day';
  const today = hours[local(now).day];
  return today ? `Today ${clock(today[0])} to ${clock(today[1])}` : 'Closed today';
}

export const slotLabel = (time, now = Date.now()) => {
  const d = new Date(time + PKT);
  const days = Math.floor((time + PKT) / 86400000) - Math.floor((now + PKT) / 86400000);
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : DAYS[d.getUTCDay()];
  return `${day}, ${clock(d.getUTCHours() * 60 + d.getUTCMinutes())}`;
};
