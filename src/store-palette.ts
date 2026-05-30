import { useState, useEffect } from 'react';

export type PaletteType = 'default' | 'modern';

const listeners = new Set<(palette: PaletteType) => void>();
let globalPalette: PaletteType = (localStorage.getItem('app-palette') as PaletteType) || 'default';

export function useGlobalPalette() {
  const [palette, setPalette] = useState<PaletteType>(globalPalette);

  useEffect(() => {
    listeners.add(setPalette);
    return () => {
      listeners.delete(setPalette);
    };
  }, []);

  const setGlobalPalette = (newPalette: PaletteType) => {
    globalPalette = newPalette;
    localStorage.setItem('app-palette', newPalette);
    listeners.forEach(listener => listener(newPalette));
  };

  return [palette, setGlobalPalette] as const;
}

export const PALETTES = {
  default: {
    SUCCESS: '#f97316', // Orange
    INTERESTED: '#22c55e', // Green
    REACHED_NO_SUCCESS: '#a855f7', // Purple
    CALLBACK: '#eab308', // Yellow
    MESSAGE: '#3b82f6', // Blue
    NO_ANSWER: '#9ca3af', // Gray
    DISCONNECTED: '#ef4444', // Red
    DO_NOT_CALL: '#000000', // Black
    REACHED: '#22c55e', // Legacy
  },
  modern: {
    SUCCESS: '#10B981', // emerald
    INTERESTED: '#34D399', // lighter green
    CALLBACK: '#F59E0B', // amber
    MESSAGE: '#3B82F6', // blue
    REACHED_NO_SUCCESS: '#8B5CF6', // purple
    NO_ANSWER: '#6B7280', // gray
    DISCONNECTED: '#EF4444', // red
    DO_NOT_CALL: '#991B1B', // dark red
    REACHED: '#34D399', // Legacy
  }
};
