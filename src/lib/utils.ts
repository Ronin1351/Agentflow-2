import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Helper to parse 'YYYY-MM-DD' as local time midnight instead of UTC midnight
export function parseLocal(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const STATUS_COLORS = {
  SUCCESS: '#f97316', // Orange
  INTERESTED: '#22c55e', // Green
  REACHED_NO_SUCCESS: '#a855f7', // Purple
  CALLBACK: '#eab308', // Yellow
  MESSAGE: '#3b82f6', // Blue
  NO_ANSWER: '#9ca3af', // Gray
  DISCONNECTED: '#ef4444', // Red
  DO_NOT_CALL: '#000000', // Black
  REACHED: '#22c55e', // Legacy
};

export const STATUS_LABELS = {
  SUCCESS: 'Success',
  INTERESTED: 'Interested',
  REACHED_NO_SUCCESS: 'Reached [No Success]',
  CALLBACK: 'Callback Requested',
  MESSAGE: 'Left Message',
  NO_ANSWER: 'No Answer',
  DISCONNECTED: 'Disconnected',
  DO_NOT_CALL: 'Do Not Call',
  REACHED: 'Legacy Reached',
};
