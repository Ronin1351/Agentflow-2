import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { useGlobalDate } from '../store-date';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { parseLocal } from '../lib/utils';
import { FileText, Plus, User, Phone, Calendar as CalendarIcon, Clock, Send, Trash2 } from 'lucide-react';
import { useSessionStore } from '../useSessionStore';

export default function Report() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [appointmentTime, setAppointmentTime] = useState('09:00');
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, isImpersonating, activeAgent } = useSessionStore();
  const targetAgentId = isImpersonating ? activeAgent?.id : currentUser.id;

  const tzPrimary = 'Asia/Manila';
  const [globalDate, setGlobalDate] = useGlobalDate();

  // We want to fetch appointments that were *created* today, or maybe for the report, just any appointments they want to include?
  // Let's create a date filter for the report, defaulting to today.
  const [reportDate, setReportDate] = useState(globalDate);

  useEffect(() => {
    setReportDate(globalDate);
    setAppointmentDate(globalDate);
  }, [globalDate]);

  useEffect(() => {
    if (reportDate && reportDate !== globalDate) {
      setGlobalDate(reportDate);
      setAppointmentDate(reportDate);
    }
  }, [reportDate, globalDate, setGlobalDate]);

  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const appointmentsData = useLiveQuery(
    async () => {
      let apps = await db.appointments.toArray();
      if (targetAgentId) {
        apps = apps.filter(a => a.agent_id === targetAgentId);
      }
      return apps;
    },
    [targetAgentId]
  );

  const appointments = appointmentsData?.filter(app => {
    // Check if it was created on the `reportDate` in Philippines Time
    const createdStr = formatInTimeZone(new Date(app.createdAt), tzPrimary, 'yyyy-MM-dd');
    return createdStr === reportDate;
  }) || [];

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !phone || !appointmentDate || !appointmentTime) return;

    const record = {
      firstName,
      lastName,
      phone,
      appointmentDate,
      appointmentTime,
      createdAt: Date.now(),
      agent_id: targetAgentId,
    };

    await db.appointments.add(record);

    if (currentUser.id !== targetAgentId) {
       await db.audit_logs.add({
         timestamp: new Date().toISOString(),
         operator_id: currentUser.id,
         target_employee_id: targetAgentId || 'unknown',
         action_type: 'INSERT',
         new_data: JSON.stringify(record)
       });
    }

    setFirstName('');
    setLastName('');
    setPhone('');
    setAppointmentTime('09:00');
  };

  const handleDelete = async (id: number) => {
    const record = await db.appointments.get(id);
    await db.appointments.delete(id);

    if (currentUser.id !== targetAgentId) {
       await db.audit_logs.add({
         timestamp: new Date().toISOString(),
         operator_id: currentUser.id,
         target_employee_id: targetAgentId || 'unknown',
         action_type: 'DELETE',
         old_data: JSON.stringify(record)
       });
    }

    setConfirmDelete(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mt-2 hover:animate-none">
      <header className="flex justify-between items-end flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent flex items-center gap-2">
            <FileText className="w-8 h-8 text-white" />
            End of Day Report
          </h2>
          <p className="text-zinc-500 text-sm">Log your successful appointments and generate daily reports.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ADD APPOINTMENT FORM */}
        <section className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10">
          <h3 className="text-xs font-bold uppercase tracking-widest mb-6" style={{ color: STATUS_COLORS.SUCCESS }}>Log Successful Appointment</h3>
          
          <form onSubmit={handleAddAppointment} className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">First Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input required value={firstName} onChange={e => setFirstName(e.target.value)} type="text" className="w-full bg-black/20 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white focus:outline-none transition-colors" style={{ outlineColor: STATUS_COLORS.SUCCESS }} placeholder="John" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">Last Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input required value={lastName} onChange={e => setLastName(e.target.value)} type="text" className="w-full bg-black/20 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white focus:outline-none transition-colors" style={{ outlineColor: STATUS_COLORS.SUCCESS }} placeholder="Doe" />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input required value={phone} onChange={e => setPhone(e.target.value)} type="tel" className="w-full bg-black/20 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white focus:outline-none transition-colors" style={{ outlineColor: STATUS_COLORS.SUCCESS }} placeholder="(555) 123-4567" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">Appointment Date</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input required value={appointmentDate} onChange={e => setAppointmentDate(e.target.value)} type="date" className="w-full bg-black/20 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white focus:outline-none transition-colors [color-scheme:dark]" style={{ outlineColor: STATUS_COLORS.SUCCESS }} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">Appointment Time</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input required value={appointmentTime} onChange={e => setAppointmentTime(e.target.value)} type="time" className="w-full bg-black/20 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white focus:outline-none transition-colors [color-scheme:dark]" style={{ outlineColor: STATUS_COLORS.SUCCESS }} />
                </div>
              </div>
            </div>

            <button type="submit" className="w-full text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg active:scale-[0.98] mt-4 flex items-center justify-center gap-2 hover:brightness-110" style={{ backgroundColor: STATUS_COLORS.SUCCESS, boxShadow: `0 10px 15px -3px ${STATUS_COLORS.SUCCESS}33` }}>
              <Plus className="w-5 h-5" />
              Log Appointment
            </button>
          </form>
        </section>

        {/* GENERATED REPORT VIEW */}
        <section className="bg-zinc-900 border border-white/10 p-6 rounded-3xl shadow-xl flex flex-col relative overflow-hidden">
           <div className="absolute top-0 right-0 p-6 opacity-5 text-white pointer-events-none">
             <Send className="w-32 h-32" />
           </div>

           <div className="flex justify-between items-center mb-6 relative z-10">
             <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Preview Report</h3>
             <input 
                type="date" 
                value={reportDate} 
                onChange={(e) => setReportDate(e.target.value)} 
                className="bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white [color-scheme:dark] focus:outline-none transition-colors"
                style={{ outlineColor: STATUS_COLORS.SUCCESS }}
             />
           </div>

           <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl p-6 font-mono text-xs sm:text-sm text-zinc-300 overflow-y-auto space-y-4 relative z-10">
              <div className="border-b border-zinc-800 pb-4 mb-4">
                 <p className="text-white font-bold text-base mb-1">DAILY SUCCESS REPORT</p>
                 <p>Date Generated: {format(parseLocal(reportDate), 'MMMM dd, yyyy')}</p>
                 <p>Generated At (PH Time): {formatInTimeZone(new Date(), tzPrimary, 'hh:mm a')}</p>
                 <p className="mt-2 font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>Total Appointments Booked: {appointments.length}</p>
              </div>

              {appointments.length === 0 ? (
                <p className="text-zinc-600 italic">No appointments logged for this date yet.</p>
              ) : (
                <div className="space-y-6">
                  {appointments.map((app, index) => (
                    <div key={app.id} className="relative group/apt">
                      {confirmDelete === app.id ? (
                        <div className="absolute -left-2 top-0 flex items-center gap-1 bg-zinc-900 border border-red-500/30 rounded p-1 z-10">
                          <button onClick={() => handleDelete(app.id!)} className="text-[10px] bg-red-500 hover:bg-red-600 text-white px-1.5 py-0.5 rounded">Delete?</button>
                          <button onClick={() => setConfirmDelete(null)} className="text-[10px] bg-zinc-700 hover:bg-zinc-600 text-white px-1.5 py-0.5 rounded">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmDelete(app.id!)} className="absolute -left-2 top-1 opacity-0 group-hover/apt:opacity-100 p-1 text-red-500 hover:bg-red-500/10 rounded transition-all"><Trash2 className="w-3 h-3" /></button>
                      )}
                      
                      <p className="font-bold text-white">[{index + 1}] APPOINTMENT DETAILS</p>
                      <p className="ml-4"><span className="text-zinc-500">Name:</span> {app.firstName} {app.lastName}</p>
                      <p className="ml-4"><span className="text-zinc-500">Phone:</span> {app.phone}</p>
                      <p className="ml-4"><span className="text-zinc-500">Date:</span> {format(parseLocal(app.appointmentDate), 'MM/dd/yyyy')}</p>
                      <p className="ml-4"><span className="text-zinc-500">Time:</span> {app.appointmentTime}</p>
                    </div>
                  ))}
                  
                  <div className="mt-8 pt-4 border-t border-zinc-800 text-zinc-500">
                    <p>End of report.</p>
                  </div>
                </div>
              )}
           </div>

           <button 
             onClick={() => {
               const reportText = `DAILY SUCCESS REPORT
Date: ${format(parseLocal(reportDate), 'MM/dd/yyyy')}
Total Appointments: ${appointments.length}

${appointments.map((app, i) => `${i + 1}. ${app.firstName} ${app.lastName} | Phone: ${app.phone} | Appt: ${format(parseLocal(app.appointmentDate), 'MM/dd/yyyy')} at ${app.appointmentTime}`).join('\n\n')}`;
               navigator.clipboard.writeText(reportText);
               setCopied(true);
               setTimeout(() => setCopied(false), 2000);
             }}
             disabled={appointments.length === 0}
             className="w-full bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:hover:bg-white/10 text-white font-bold py-3 px-4 rounded-xl transition-all active:scale-[0.98] mt-4 flex items-center justify-center gap-2 relative z-10"
           >
             <FileText className="w-4 h-4" />
             {copied ? 'Copied to Clipboard!' : 'Copy Report to Clipboard'}
           </button>
        </section>
      </div>

    </div>
  );
}
