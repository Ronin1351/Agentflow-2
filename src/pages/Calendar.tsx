import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { format, subDays, addDays, eachDayOfInterval, startOfWeek, endOfWeek, startOfMonth, endOfMonth, getDay, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';
import { Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useGlobalDate } from '../store-date';
import { parseLocal } from '../lib/utils';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { useSessionStore } from '../useSessionStore';

export default function Calendar() {
  const [view, setView] = useState<'HEATMAP' | 'WEEKLY' | 'MONTHLY'>('HEATMAP');
  const [globalDateStr] = useGlobalDate();
  const [calendarDate, setCalendarDate] = useState(() => parseLocal(globalDateStr));
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, isImpersonating, activeAgent } = useSessionStore();
  const targetAgentId = isImpersonating ? activeAgent?.id : currentUser.id;

  // Sync calendar date with global date conditionally, keeping it simple.
  useEffect(() => {
    setCalendarDate(parseLocal(globalDateStr));
  }, [globalDateStr]);

  const data = useLiveQuery(async () => {
    const today = new Date(); // Always use real today for the 90 days heatmap anchor?
    // User might want to browse history using calendarDate. Let's base everything off calendarDate.
    
    // Get last 90 days for general data based on calendarDate
    const startDate = subDays(calendarDate, 89);
    
    // For complete views:
    const weekStart = startOfWeek(calendarDate);
    const weekEnd = endOfWeek(calendarDate);
    const monthStart = startOfMonth(calendarDate);
    const monthEnd = endOfMonth(calendarDate);

    const minStart = new Date(Math.min(startDate.getTime(), weekStart.getTime(), monthStart.getTime()));

    let calls = await db.calls.where('timestamp').aboveOrEqual(minStart.getTime()).toArray();
    if (targetAgentId) {
      calls = calls.filter(c => c.agent_id === targetAgentId);
    }
    
    // We dynamically tally calls into dayMap
    const dayMap = new Map();
    calls.forEach(call => {
      let existing = dayMap.get(call.date);
      if (!existing) {
        existing = { date: call.date, total: 0, successes: 0 };
        dayMap.set(call.date, existing);
      }
      existing.total++;
      if (call.status === 'SUCCESS') {
        existing.successes++;
      }
    });

    // Heatmap data should specifically only contain the 90 days interval
    const heatMapDays = eachDayOfInterval({ start: startDate, end: calendarDate });
    const heatmap = heatMapDays.map(d => {
      const dateStr = format(d, 'yyyy-MM-dd');
      return dayMap.get(dateStr) || { date: dateStr, total: 0, successes: 0 };
    });

    // Weekly Data
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
    const weekData = weekDays.map(d => {
      const dateStr = format(d, 'yyyy-MM-dd');
      const info = dayMap.get(dateStr) || { total: 0, successes: 0 };
      return { 
        date: d, 
        label: format(d, 'EEE'), 
        dateLabel: format(d, 'MMM d'),
        total: info.total, 
        successes: info.successes 
      };
    });

    // Monthly Data
    const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const paddingStart = getDay(monthStart); // 0 = Sunday
    
    const calendarGrid = [];
    for (let i = 0; i < paddingStart; i++) {
       calendarGrid.push(null); // empty cells
    }
    monthDays.forEach(d => {
       const dateStr = format(d, 'yyyy-MM-dd');
       const info = dayMap.get(dateStr) || { total: 0, successes: 0 };
       calendarGrid.push({
         date: d,
         dayNum: format(d, 'd'),
         ...info
       });
    });

    return {
      heatmap,
      recentCalls: calls,
      weekData,
      calendarGrid,
      monthName: format(calendarDate, 'MMMM yyyy'),
      weekRange: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
    };
  }, [calendarDate]);

  if (!data) return <div className="animate-pulse flex space-x-4"><div className="h-4 bg-zinc-800 rounded w-1/4"></div></div>;

  const getIntensityClass = (successes: number) => {
    if (successes === 0) return 'bg-[#161b22] border border-white/5';
    if (paletteKey === 'modern') {
      if (successes < 3) return 'bg-emerald-950 border border-emerald-900/50 text-emerald-200';
      if (successes < 8) return 'bg-emerald-800 border border-emerald-700/50 text-emerald-100';
      if (successes < 15) return 'bg-emerald-600 border border-emerald-500/50 text-white';
      return 'bg-emerald-400 border border-emerald-400 text-black';
    } else {
      if (successes < 3) return 'bg-orange-950 border border-orange-900/50 text-orange-200';
      if (successes < 8) return 'bg-orange-800 border border-orange-700/50 text-orange-100';
      if (successes < 15) return 'bg-orange-600 border border-orange-500/50 text-white';
      return 'bg-orange-400 border border-orange-400 text-black';
    }
  };

  const shiftDate = (direction: 'prev' | 'next') => {
    if (view === 'WEEKLY') {
      setCalendarDate(prev => direction === 'prev' ? subWeeks(prev, 1) : addWeeks(prev, 1));
    } else if (view === 'MONTHLY') {
      setCalendarDate(prev => direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1));
    } else {
      setCalendarDate(prev => direction === 'prev' ? subDays(prev, 90) : addDays(prev, 90)); // Or leave heatmap alone
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mt-2">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">Consistency Calendar</h2>
          <p className="text-zinc-500 text-sm">Long-term tracking and daily momentum.</p>
        </div>
        <div className="flex bg-white/5 backdrop-blur-md p-1 rounded-xl border border-white/10 shrink-0">
          {['HEATMAP', 'WEEKLY', 'MONTHLY'].map((f) => (
            <button
              key={f}
              onClick={() => {
                setView(f as any);
                setCalendarDate(parseLocal(globalDateStr)); // Reset to selected global date when changing views
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                view === f 
                  ? 'bg-zinc-800 text-white' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      {view !== 'HEATMAP' && (
        <div className="flex items-center justify-between bg-white/5 p-4 rounded-3xl border border-white/10">
          <button 
            onClick={() => shiftDate('prev')}
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-bold text-zinc-300 text-sm tracking-wide">
            {view === 'WEEKLY' ? data.weekRange : data.monthName}
          </span>
          <button 
            onClick={() => shiftDate('next')}
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {view === 'HEATMAP' && (
        <>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-10 shadow-sm overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="flex gap-1 flex-wrap">
                {data.heatmap.map((day, i) => (
                  <div 
                    key={day.date} 
                    title={`${day.date}: ${day.successes} successes / ${day.total} total`}
                    className={`w-[14px] h-[14px] rounded-[3px] transition-colors hover:scale-125 hover:z-10 cursor-pointer ${getIntensityClass(day.successes)}`}
                  />
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                 <span>90 Days Ago</span>
                 <div className="flex items-center gap-2">
                   <span>Less</span>
                   <div className="flex gap-1">
                     <div className="w-[14px] h-[14px] rounded-[3px] bg-[#161b22] border border-border"></div>
                     <div className={`w-[14px] h-[14px] rounded-[3px] ${paletteKey === 'modern' ? 'bg-emerald-950 border-emerald-900/50' : 'bg-orange-950 border-orange-900/50'}`}></div>
                     <div className={`w-[14px] h-[14px] rounded-[3px] ${paletteKey === 'modern' ? 'bg-emerald-800 border-emerald-700/50' : 'bg-orange-800 border-orange-700/50'}`}></div>
                     <div className={`w-[14px] h-[14px] rounded-[3px] ${paletteKey === 'modern' ? 'bg-emerald-600 border-emerald-500/50' : 'bg-orange-600 border-orange-500/50'}`}></div>
                     <div className={`w-[14px] h-[14px] rounded-[3px] ${paletteKey === 'modern' ? 'bg-emerald-400 border-emerald-400' : 'bg-orange-400 border-orange-400'}`}></div>
                   </div>
                   <span>More</span>
                 </div>
                 <span>Selected Data</span>
              </div>
            </div>
          </div>
          
          <section className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-sm">
             <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">Pulse (Last 14 days of selection)</h3>
             <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.heatmap.slice(-14)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(t) => format(parseLocal(t), 'MMM d')} stroke="#52525b" fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={11} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#27272a', opacity: 0.4 }} 
                    content={({active, payload, label}) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-zinc-900 border border-white/10 p-3 rounded-lg shadow-xl">
                            <p className="text-zinc-400 text-xs mb-2">{format(parseLocal(label), 'MMM d, yyyy')}</p>
                            <div className="flex flex-col gap-1 text-sm w-32">
                              <div className="flex justify-between font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>
                                <span>Success:</span>
                                <span>{payload[0]?.payload?.successes || 0}</span>
                              </div>
                              <div className="flex justify-between text-zinc-500">
                                <span>Total:</span>
                                <span>{payload[0]?.payload?.total || 0}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="successes" fill={STATUS_COLORS.SUCCESS} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {view === 'WEEKLY' && (
        <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
           {data.weekData.map(day => (
             <div key={day.label} className={`border rounded-3xl p-5 flex flex-col items-center justify-center min-h-[140px] text-center ${day.successes > 0 ? getIntensityClass(day.successes) : 'bg-white/5 border-white/10'}`}>
               <span className="text-xs uppercase tracking-widest font-bold opacity-70 mb-1">{day.label}</span>
               <span className="text-[10px] text-zinc-500 mb-2">{day.dateLabel}</span>
               <span className="text-3xl font-black">{day.successes}</span>
               <span className="text-[10px] uppercase font-semibold opacity-60 mt-1">{day.total} actions</span>
             </div>
           ))}
        </div>
      )}

      {view === 'MONTHLY' && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-10 shadow-sm relative">
           <div className="grid grid-cols-7 gap-2">
             {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
               <div key={d} className="text-center text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">{d}</div>
             ))}
             {data.calendarGrid.map((day, i) => (
               <div key={i} className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative ${day ? (day.successes > 0 ? getIntensityClass(day.successes) : 'bg-transparent border border-white/5 hover:bg-white/5 transition-colors') : 'opacity-0'}`}>
                 {day && (
                   <>
                     <span className={`text-xs font-bold opacity-80 ${day.successes === 0 ? 'text-zinc-500' : ''}`}>{day.dayNum}</span>
                     {day.successes > 0 && <span className="absolute bottom-2 text-[10px] font-black">{day.successes}</span>}
                     {day.successes === 0 && day.total > 0 && <span className="absolute bottom-2 text-[10px] font-medium text-zinc-500">{day.total} tr</span>}
                   </>
                 )}
               </div>
             ))}
           </div>
        </div>
      )}

    </div>
  );
}
