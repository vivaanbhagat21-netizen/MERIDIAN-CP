export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function isValidDate(value?: string | Date | null): boolean {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

export function toInputDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(0, 16);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDay(value?: string | Date | null) {
  if (!value) return "No Due Date";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "No Due Date";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function formatTime(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function monthMatrix(anchor: Date) {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const startDay = (start.getDay() + 6) % 7;
  const days: Date[] = [];
  const cursor = new Date(start);
  cursor.setDate(cursor.getDate() - startDay);
  for (let i = 0; i < 42; i += 1) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function reminderCopy(difficulty: number, lengthMinutes: number) {
  const extra = Math.round(((difficulty - 1) / 4) * 2 + Math.min(lengthMinutes / 180, 1));
  const days = 3 + extra;
  return `${days} day${days === 1 ? "" : "s"} before due`;
}

export function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}
