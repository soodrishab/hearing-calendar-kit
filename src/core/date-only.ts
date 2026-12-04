export type DateOnly = string & { readonly dateOnly: unique symbol };

export const earliestDate = '1900-01-01';
export const latestDate = '2100-12-31';

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function parseDateOnly(raw: unknown): DateOnly | undefined {
  if (typeof raw !== 'string' || raw.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return;
  if (raw < earliestDate || raw > latestDate) return;
  const [year, month, day] = raw.split('-').map(Number);
  if (month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)) return raw as DateOnly;
}

export function nextDateOnly(date: DateOnly): string {
  let [year, month, day] = date.split('-').map(Number);
  if (day === daysInMonth(year, month)) {
    day = 1;
    month++;
    if (month === 13) {
      month = 1;
      year++;
    }
  } else {
    day++;
  }
  return [year, month, day].map(value => String(value).padStart(2, '0')).join('-');
}
