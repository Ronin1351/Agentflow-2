import Dexie, { type EntityTable } from 'dexie';

export type CallStatus = 'SUCCESS' | 'INTERESTED' | 'REACHED_NO_SUCCESS' | 'CALLBACK' | 'MESSAGE' | 'NO_ANSWER' | 'DISCONNECTED' | 'DO_NOT_CALL' | 'REACHED';

export interface CallRecord {
  id?: number;
  status: CallStatus;
  timestamp: number;
  date: string; // YYYY-MM-DD
  hour: number; // 0-23
  weekday: number; // 0-6 (0 = Sunday per date-fns getDay)
  week: number;
  month: number;
  year: number;
  agent_id?: string;
}

export interface AppointmentRecord {
  id?: number;
  firstName: string;
  lastName: string;
  phone: string;
  appointmentDate: string;
  appointmentTime: string;
  createdAt: number;
  agent_id?: string;
}

export interface UserRecord {
  id: string;
  first_name: string;
  last_name: string;
  role: 'agent' | 'supervisor';
  supervisor_id?: string;
}

export interface AuditLogRecord {
  id?: number;
  timestamp: string;
  operator_id: string;
  target_employee_id: string;
  action_type: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data?: string;
  new_data?: string;
}

export const db = new Dexie('AgentFlowDB') as Dexie & {
  calls: EntityTable<CallRecord, 'id'>;
  appointments: EntityTable<AppointmentRecord, 'id'>;
  users: EntityTable<UserRecord, 'id'>;
  audit_logs: EntityTable<AuditLogRecord, 'id'>;
  settings: EntityTable<{ id: string; value: any }, 'id'>;
};

db.version(1).stores({
  calls: '++id, status, timestamp, date, hour, weekday, week, month, year, [date+status]',
  settings: 'id'
});

db.version(2).stores({
  calls: '++id, status, timestamp, date, hour, weekday, week, month, year, [date+status]',
  appointments: '++id, firstName, lastName, phone, appointmentDate, createdAt',
  settings: 'id'
});

db.version(3).stores({
  calls: '++id, status, timestamp, date, hour, weekday, week, month, year, agent_id, [date+status], [date+agent_id]',
  appointments: '++id, firstName, lastName, phone, appointmentDate, createdAt, agent_id',
  users: 'id, role, supervisor_id',
  audit_logs: '++id, timestamp, operator_id, target_employee_id, action_type',
  settings: 'id'
});
