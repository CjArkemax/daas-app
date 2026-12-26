import { MAX_SESSION_MINUTES, MIN_SESSION_MINUTES } from './constants';
import { formatClockTime } from './format';

export function clampMinutes(value: number): number {
  return Math.min(MAX_SESSION_MINUTES, Math.max(MIN_SESSION_MINUTES, Math.round(value)));
}

export function splitMinutes(total: number): { hours: number; minutes: number } {
  const safe = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  return {
    hours: Math.floor(safe / 60),
    minutes: safe % 60,
  };
}

export function minutesToLabel(minutes: number): string {
  const { hours, minutes: mins } = splitMinutes(minutes);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatPreview(minutes: number): string {
  const { hours, minutes: mins } = splitMinutes(minutes);

  if (hours > 0 && mins > 0) {
    return `${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${mins}m`;
}

export function getEndClock(startMs: number, minutes: number): string {
  return formatClockTime(new Date(startMs + minutes * 60_000));
}
