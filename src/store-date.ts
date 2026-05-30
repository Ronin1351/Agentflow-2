import { useState, useEffect } from 'react';
import { format } from 'date-fns';

const listeners = new Set<(date: string) => void>();
let globalDate = format(new Date(), 'yyyy-MM-dd');

export function useGlobalDate() {
  const [date, setDate] = useState(globalDate);

  useEffect(() => {
    listeners.add(setDate);
    return () => {
      listeners.delete(setDate);
    };
  }, []);

  const setGlobalDate = (newDate: string) => {
    globalDate = newDate;
    listeners.forEach(listener => listener(newDate));
  };

  return [date, setGlobalDate] as const;
}
