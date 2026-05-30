import { logCall } from '../services/callService';
import { CallStatus } from '../db';
import { useTodayStats } from '../hooks/useStats';
import { useGlobalDate } from '../store-date';
import { PhoneOff, MessageSquare, UserCheck, Trophy, Target, ShieldAlert, PhoneMissed, CalendarClock, PhoneCall, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { parseLocal } from '../lib/utils';
import { useGlobalPalette, PALETTES, PaletteType } from '../store-palette';

import { useSessionStore } from '../useSessionStore';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useGlobalDate();
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, activeAgent, isImpersonating } = useSessionStore();
  
  const targetAgentId = isImpersonating ? activeAgent?.id : currentUser.id;
  
  const stats = useTodayStats(selectedDate, targetAgentId);

  const handleAction = async (status: CallStatus) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(50);
    }
    await logCall(status, selectedDate, targetAgentId, currentUser.id);
  };

  if (!stats) return <div className="animate-pulse flex space-x-4"><div className="h-4 bg-zinc-800 rounded w-1/4"></div></div>;

  // Enhance data with Chicago Time
  const tzPrimary = 'Asia/Manila';
  const tzSecondary = 'America/Chicago';
  const now = new Date();

  const enhancedByHour = stats.byHour.map(point => {
    const isoStr = `${selectedDate}T${point.hour.toString().padStart(2, '0')}:00:00+08:00`; 
    const d = new Date(isoStr);
    const chicagoLabel = formatInTimeZone(d, tzSecondary, 'ha');
    const rate = point.total > 0 ? (point.SUCCESS / point.total) * 100 : 0;
    return { ...point, chicagoLabel, rate };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const phLabel = label > 12 ? `${label-12} PM` : label === 0 ? '12 AM' : label === 12 ? '12 PM' : `${label} AM`;
      const chiLabel = payload[0].payload.chicagoLabel;
      const rate = payload[0].payload.rate;
      
      return (
        <div className="bg-bg-card border border-white/10 p-3 rounded-lg shadow-xl shadow-black/50 backdrop-blur-xl">
          <div className="flex flex-col mb-2 border-b border-white/10 pb-2">
            <span className="text-zinc-100 text-xs font-bold">{phLabel} PH</span>
            <span className="text-xs font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>{chiLabel} CHI</span>
          </div>
          <div className="flex justify-between items-center gap-4 mb-2">
            <span className="text-zinc-400 text-xs">Success Rate:</span>
            <span className="text-xs font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>{rate.toFixed(0)}%</span>
          </div>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm justify-between w-32">
              <span className="text-zinc-500">{entry.name}</span>
              <span className="font-bold" style={{ color: entry.fill }}>{entry.value}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const isToday = selectedDate === format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="space-y-6 md:space-y-8 flex flex-col h-full animate-in fade-in duration-500 mt-2">
      <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end shrink-0 gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">
            {isToday ? "Today's Pulse" : format(parseLocal(selectedDate), 'MMMM d, yyyy')}
          </h2>
          <p className="text-zinc-500 text-sm">{stats.total} total actions {isToday ? 'today' : 'on this date'}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-zinc-500" />
          <input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)} 
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-zinc-300 [color-scheme:dark] focus:outline-none transition-colors"
            style={{ outlineColor: STATUS_COLORS.SUCCESS }}
          />
          {!isToday && (
            <button 
              onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
              className="text-xs hover:opacity-80 transition-opacity"
              style={{ color: STATUS_COLORS.SUCCESS }}
            >
              Today
            </button>
          )}
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 lg:grid-cols-8 gap-4 shrink-0">
        {[
          { key: 'SUCCESS', label: 'Success', count: stats.counts.SUCCESS },
          { key: 'INTERESTED', label: 'Interested', count: stats.counts.INTERESTED },
          { key: 'REACHED_NO_SUCCESS', label: 'Reached [-]', count: stats.counts.REACHED_NO_SUCCESS + stats.counts.REACHED },
          { key: 'CALLBACK', label: 'Callback', count: stats.counts.CALLBACK },
          { key: 'MESSAGE', label: 'Message', count: stats.counts.MESSAGE },
          { key: 'NO_ANSWER', label: 'No Answer', count: stats.counts.NO_ANSWER },
          { key: 'DISCONNECTED', label: 'Disconnected', count: stats.counts.DISCONNECTED },
          { key: 'DO_NOT_CALL', label: 'Do Not Call', count: stats.counts.DO_NOT_CALL },
        ].map((stat, i) => {
          const color = STATUS_COLORS[stat.key as keyof typeof STATUS_COLORS];
          return (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl flex flex-col items-center justify-center text-center shadow-neumo"
              style={{
                boxShadow: `inset 0px 0px 10px ${color}10, 4px 4px 8px rgba(0,0,0,0.4), -4px -4px 8px rgba(255,255,255,0.03)`
              }}
            >
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest leading-tight mb-1" style={{ color }}>{stat.label}</span>
              <div className="text-2xl sm:text-3xl font-bold" style={{ color: i === 0 ? color : '#f4f4f5' }}>
                {stat.count}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Action Buttons */}
      <section className="shrink-0">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 ml-1">Log Action</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
          
          {[
            { key: 'SUCCESS', label: 'SUCCESS', icon: Trophy },
            { key: 'INTERESTED', label: 'INTERESTED', icon: UserCheck },
            { key: 'REACHED_NO_SUCCESS', label: 'REACHED [NO SUCC]', icon: PhoneCall },
            { key: 'CALLBACK', label: 'CALLBACK', icon: CalendarClock },
            { key: 'MESSAGE', label: 'LEFT MESSAGE', icon: MessageSquare },
            { key: 'NO_ANSWER', label: 'NO ANSWER', icon: PhoneMissed },
            { key: 'DISCONNECTED', label: 'DISCONNECTED', icon: PhoneOff },
            { key: 'DO_NOT_CALL', label: 'DO NOT CALL', icon: ShieldAlert },
          ].map((btn) => {
            const Icon = btn.icon;
            const color = STATUS_COLORS[btn.key as keyof typeof STATUS_COLORS];
            return (
              <button 
                key={btn.key}
                onClick={() => handleAction(btn.key as CallStatus)}
                className="group relative h-24 md:h-28 rounded-2xl bg-zinc-900 border border-zinc-800 hover:brightness-110 flex flex-col items-center justify-center transition-all active:scale-[0.98] shadow-neumo"
                style={{
                  boxShadow: `inset 0px 0px 15px ${color}15, 5px 5px 12px rgba(0,0,0,0.5), -5px -5px 12px rgba(255,255,255,0.04)`
                }}
              >
                <div 
                  className="w-10 h-10 rounded-full border-2 flex items-center justify-center mb-2 group-active:scale-90 transition-transform shadow-neumo"
                  style={{
                    borderColor: `${color}80`,
                    background: btn.key === 'SUCCESS' ? color : 'transparent',
                    color: btn.key === 'SUCCESS' ? '#000' : color
                  }}
                >
                  <Icon className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <span className="font-bold tracking-wider text-[10px] md:text-xs uppercase" style={{ color }}>{btn.label}</span>
              </button>
            );
          })}
          
        </div>
      </section>

      {/* Hourly Chart */}
      <section className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 flex flex-col min-h-[300px] flex-1">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <Target className="w-4 h-4 text-zinc-400" />
            Activity Timeline (PH + CHI)
          </h3>
        </div>
        
        {stats.total === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 gap-2 opacity-60">
            <Target className="w-8 h-8" />
            <p className="text-sm font-medium">No activity for this date</p>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enhancedByHour} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis 
                  dataKey="hour" 
                  tickFormatter={(tick) => tick === 0 ? '12A' : tick < 12 ? `${tick}A` : tick === 12 ? '12P' : `${tick-12}P`}
                  stroke="#52525b" 
                  fontSize={11} 
                  tickMargin={10} 
                  axisLine={false} 
                  tickLine={false}
                />
                <YAxis stroke="#52525b" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#27272a', opacity: 0.4 }} content={<CustomTooltip />} />
                
                <Bar dataKey="DO_NOT_CALL" stackId="a" fill={STATUS_COLORS.DO_NOT_CALL} radius={[0, 0, 4, 4]} />
                <Bar dataKey="DISCONNECTED" stackId="a" fill={STATUS_COLORS.DISCONNECTED} />
                <Bar dataKey="NO_ANSWER" stackId="a" fill={STATUS_COLORS.NO_ANSWER} />
                <Bar dataKey="MESSAGE" stackId="a" fill={STATUS_COLORS.MESSAGE} />
                <Bar dataKey="CALLBACK" stackId="a" fill={STATUS_COLORS.CALLBACK} />
                <Bar dataKey="REACHED_NO_SUCCESS" stackId="a" fill={STATUS_COLORS.REACHED_NO_SUCCESS} />
                <Bar dataKey="REACHED" stackId="a" fill={STATUS_COLORS.REACHED} />
                <Bar dataKey="INTERESTED" stackId="a" fill={STATUS_COLORS.INTERESTED} />
                <Bar dataKey="SUCCESS" stackId="a" fill={STATUS_COLORS.SUCCESS} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

    </div>
  );
}
