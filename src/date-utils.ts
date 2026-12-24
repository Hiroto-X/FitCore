export interface WeekDay {
  key: string;
  letter: string;
  dayOfMonth: number;
  isToday: boolean;
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export function getCurrentWeekDays(reference: Date = new Date(), weekStartsOn: 0 | 1 = 1): WeekDay[] {
  const start = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const currentDay = start.getDay();
  const offset = (currentDay - weekStartsOn + 7) % 7;
  start.setDate(start.getDate() - offset);

  const todayKey = toDateKey(reference);
  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toDateKey(d);
    days.push({
      key,
      letter: DAY_LETTERS[d.getDay()],
      dayOfMonth: d.getDate(),
      isToday: key === todayKey,
    });
  }
  return days;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatHeaderDate(date: Date = new Date()): string {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
}

export function formatMonthYear(date: Date = new Date()): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

/** Cells for a Sunday-first month grid. `null` pads the first and last weeks. */
export function getMonthGrid(year: number, month: number): (Date | null)[] {
  const lead = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array(lead).fill(null);
  for (let day = 1; day <= length; day++) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
