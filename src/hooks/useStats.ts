import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { format } from 'date-fns';

export function useTodayStats(targetDateStr?: string, agentId?: string | null) {
  const targetDate = targetDateStr || format(new Date(), 'yyyy-MM-dd');
  
  return useLiveQuery(async () => {
    let calls = await db.calls.where('date').equals(targetDate).toArray();
    
    if (agentId) {
      calls = calls.filter(c => c.agent_id === agentId);
    }
    
    const counts = {
      SUCCESS: 0,
      INTERESTED: 0,
      REACHED_NO_SUCCESS: 0,
      CALLBACK: 0,
      MESSAGE: 0,
      NO_ANSWER: 0,
      DISCONNECTED: 0,
      DO_NOT_CALL: 0,
      REACHED: 0,
    };
    
    const byHour = new Array(24).fill(0).map((_, i) => ({
      hour: i,
      SUCCESS: 0,
      INTERESTED: 0,
      REACHED_NO_SUCCESS: 0,
      CALLBACK: 0,
      MESSAGE: 0,
      NO_ANSWER: 0,
      DISCONNECTED: 0,
      DO_NOT_CALL: 0,
      REACHED: 0,
      total: 0
    }));

    calls.forEach(c => {
      if (byHour[c.hour] && byHour[c.hour][c.status] !== undefined) {
        byHour[c.hour][c.status as keyof typeof counts]++;
        byHour[c.hour].total++;
      }
      if (counts[c.status as keyof typeof counts] !== undefined) {
        counts[c.status as keyof typeof counts]++;
      }
    });

    return {
      total: calls.length,
      counts,
      byHour
    };
  }, [targetDate, agentId]);
}

export function useTotalStats(agentId?: string | null) {
  return useLiveQuery(async () => {
    if (agentId) {
      return await db.calls.where('agent_id').equals(agentId).count();
    }
    return await db.calls.count();
  }, [agentId]);
}
