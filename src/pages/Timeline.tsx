import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { format } from 'date-fns';
import { STATUS_LABELS } from '../lib/utils';
import { useGlobalDate } from '../store-date';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { Trophy, MessageSquare, PhoneOff, UserCheck, CalendarClock, PhoneMissed, PhoneCall, ShieldAlert, Calendar } from 'lucide-react';
import { useState, useEffect } from 'react';
import { deleteCall } from '../services/callService';
import { useSessionStore } from '../useSessionStore';

const ICONS = {
  SUCCESS: Trophy,
  INTERESTED: UserCheck,
  REACHED_NO_SUCCESS: PhoneCall,
  CALLBACK: CalendarClock,
  MESSAGE: MessageSquare,
  NO_ANSWER: PhoneMissed,
  DISCONNECTED: PhoneOff,
  DO_NOT_CALL: ShieldAlert,
  REACHED: UserCheck, // legacy
};

export default function Timeline() {
  const [filter, setFilter] = useState<string>('ALL');
  const [globalDate, setGlobalDate] = useGlobalDate();
  const [dateFilter, setDateFilter] = useState<string>(globalDate); // YYYY-MM-DD
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, isImpersonating, activeAgent } = useSessionStore();
  const targetAgentId = isImpersonating ? activeAgent?.id : currentUser.id;

  useEffect(() => {
    setDateFilter(globalDate);
  }, [globalDate]);

  useEffect(() => {
    if (dateFilter && dateFilter !== globalDate) {
      setGlobalDate(dateFilter);
    }
  }, [dateFilter, globalDate, setGlobalDate]);
  
  const calls = useLiveQuery(async () => {
    let all;
    if (dateFilter) {
      all = await db.calls.where('date').equals(dateFilter).reverse().sortBy('timestamp');
    } else {
      all = await db.calls.orderBy('timestamp').reverse().toArray();
    }

    if (targetAgentId) {
      all = all.filter(c => c.agent_id === targetAgentId);
    }

    if (filter !== 'ALL') {
      return all.filter(c => c.status === filter);
    }
    return all;
  }, [filter, dateFilter, targetAgentId]);

  if (!calls) return <div className="animate-pulse flex space-x-4"><div className="h-4 bg-zinc-800 rounded w-1/4"></div></div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mt-2">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">Timeline</h2>
          <p className="text-zinc-500 text-sm">Chronological feed of your raw actions.</p>
        </div>
        
        <div className="flex flex-col gap-3 md:items-end shrink-0">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-zinc-500" />
            <input 
              type="date" 
              value={dateFilter} 
              onChange={(e) => setDateFilter(e.target.value)} 
              className="bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-zinc-300 [color-scheme:dark] focus:outline-none transition-colors"
              style={{ outlineColor: STATUS_COLORS.SUCCESS }}
            />
            {dateFilter !== format(new Date(), 'yyyy-MM-dd') && (
              <button 
                onClick={() => setDateFilter(format(new Date(), 'yyyy-MM-dd'))}
                className="text-xs hover:opacity-80 transition-opacity"
                style={{ color: STATUS_COLORS.SUCCESS }}
              >
                Today
              </button>
            )}
          </div>
          
          <div className="flex bg-white/5 backdrop-blur-md p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-[100vw] md:max-w-none w-full">
            {['ALL', 'SUCCESS', 'INTERESTED', 'REACHED_NO_SUCCESS', 'CALLBACK', 'MESSAGE', 'NO_ANSWER', 'DISCONNECTED', 'DO_NOT_CALL'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                  filter === f 
                    ? 'bg-zinc-800 text-white' 
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {f === 'ALL' ? 'All' : STATUS_LABELS[f as keyof typeof STATUS_LABELS] || f}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden">
        {calls.length === 0 ? (
          <div className="text-center py-20 text-zinc-500 text-sm font-medium">
            No events found for this filter.
          </div>
        ) : (
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
            {calls.map((call, i) => {
              const Icon = ICONS[call.status as keyof typeof ICONS];
              const color = STATUS_COLORS[call.status as keyof typeof STATUS_COLORS];
              
              return (
                <div key={call.id || i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  {/* Icon */}
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-[#09090b] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10" style={{ color }}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center opacity-80" style={{ backgroundColor: color + '20' }}>
                       <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  
                  {/* Card */}
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white/5 backdrop-blur-sm border border-white/10 p-4 rounded-2xl shadow-sm md:group-even:text-right hover:bg-white/10 transition-colors relative group/card">
                    {confirmDelete === call.id ? (
                      <div className="absolute right-2 top-2 md:group-even:right-auto md:group-even:left-2 flex items-center gap-2 z-10 bg-zinc-900 rounded-lg p-1 border border-red-500/50">
                        <span className="text-[10px] text-red-400 font-bold px-1">Delete?</span>
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            deleteCall(Number(call.id), targetAgentId, currentUser.id).catch(err => console.error("Error deleting:", err));
                            setConfirmDelete(null);
                          }}
                          className="bg-red-500 hover:bg-red-600 text-white p-1 rounded transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>
                        </button>
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setConfirmDelete(null);
                          }}
                          className="bg-zinc-700 hover:bg-zinc-600 text-white p-1 rounded transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setConfirmDelete(Number(call.id));
                        }}
                        title="Delete Action"
                        className="absolute right-2 top-2 md:group-even:right-auto md:group-even:left-2 p-1.5 rounded-full text-zinc-500 hover:text-red-500 hover:bg-red-500/10 opacity-50 hover:opacity-100 transition-all z-10"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                      </button>
                    )}
                    
                    <div className="flex items-center justify-between md:group-even:flex-row-reverse mb-1 pr-6 md:group-even:pr-0 md:group-even:pl-6">
                      <div className="font-semibold" style={{ color }}>{STATUS_LABELS[call.status as keyof typeof STATUS_LABELS] || call.status}</div>
                      <time className="text-xs text-zinc-500 font-mono">
                        {format(new Date(call.timestamp), 'h:mm a')}
                      </time>
                    </div>
                    <div className="text-xs text-zinc-600">
                      {format(new Date(call.timestamp), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
