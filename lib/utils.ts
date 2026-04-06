export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function formatDate(dateLike: string): string {
  try {
    const date = new Date(dateLike);
    if (Number.isNaN(date.getTime())) {
      return dateLike;
    }

    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const month = months[date.getUTCMonth()];
    const day = date.getUTCDate();
    const year = date.getUTCFullYear();
    const rawHour = date.getUTCHours();
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    const meridiem = rawHour >= 12 ? "PM" : "AM";
    const hour = rawHour % 12 === 0 ? 12 : rawHour % 12;

    return `${month} ${day}, ${year} at ${hour}:${minutes} ${meridiem} UTC`;
  } catch {
    return dateLike;
  }
}

export function percentLabel(value: number): string {
  return `${Math.round(value)}%`;
}

export function classes(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(" ");
}

export function summarizeText(value: string, maxLength = 60): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) {
    return "";
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}
