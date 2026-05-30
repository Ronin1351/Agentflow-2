import { db, CallStatus, CallRecord } from '../db';
import { format, getHours, getDay, getISOWeek, getMonth, getYear } from 'date-fns';

export async function logCall(status: CallStatus, customDateStr?: string, agentId?: string, operatorId?: string) {
  let now = new Date();
  
  if (customDateStr) {
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentSeconds = now.getSeconds();
    const [year, month, day] = customDateStr.split('-').map(Number);
    now = new Date(year, month - 1, day, currentHours, currentMinutes, currentSeconds);
  }
  
  const record: CallRecord = {
    status,
    timestamp: now.getTime(),
    date: format(now, 'yyyy-MM-dd'),
    hour: getHours(now),
    weekday: getDay(now),
    week: getISOWeek(now),
    month: getMonth(now) + 1, // 1-12
    year: getYear(now),
    agent_id: agentId,
  };
  
  const callId = await db.calls.add(record);

  if (operatorId && operatorId !== agentId) {
    await db.audit_logs.add({
      timestamp: now.toISOString(),
      operator_id: operatorId,
      target_employee_id: agentId || 'unknown',
      action_type: 'INSERT',
      new_data: JSON.stringify(record)
    });
  }

  return callId;
}

export async function deleteCall(id: number, targetEmployeeId?: string, operatorId?: string) {
  if (id) {
    const record = await db.calls.get(id);
    await db.calls.delete(id);

    if (operatorId && targetEmployeeId && operatorId !== targetEmployeeId) {
      await db.audit_logs.add({
        timestamp: new Date().toISOString(),
        operator_id: operatorId,
        target_employee_id: targetEmployeeId,
        action_type: 'DELETE',
        old_data: JSON.stringify(record)
      });
    }
  }
}

export async function clearAllData() {
  await db.calls.clear();
}
