export type Period = 'today' | 'week' | 'month' | 'all';

const MONTHS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

export const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Semana que empieza el lunes. */
export function startOfWeek(date: Date): Date {
  const day = startOfDay(date);
  const offset = (day.getDay() + 6) % 7;
  day.setDate(day.getDate() - offset);
  return day;
}

export const startOfMonth = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), 1);

/** Inicio del período como ISO, o null si no hay límite. */
export function periodStartIso(period: Period, now = new Date()): string | null {
  switch (period) {
    case 'today':
      return startOfDay(now).toISOString();
    case 'week':
      return startOfWeek(now).toISOString();
    case 'month':
      return startOfMonth(now).toISOString();
    case 'all':
      return null;
  }
}

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** "28 nov 2026" */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Hora local "14:05". */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** "Hoy", "Ayer" o la fecha. */
export function formatRelativeDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (isSameDay(d, now)) return 'Hoy';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Ayer';
  return formatDate(iso);
}

/** Mueve la fecha `delta` días sin pasar de "ahora". Conserva la hora. */
export function shiftDay(iso: string, delta: number, now = new Date()): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + delta);
  return (d > now ? now : d).toISOString();
}