import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Crown, Zap, Flame, Target, Download, Globe2, Focus } from 'lucide-react';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { parseLocal } from '../lib/utils';
import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { useSessionStore } from '../useSessionStore';

export default function Analytics() {
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, isImpersonating, activeAgent } = useSessionStore();
  const targetAgentId = isImpersonating ? activeAgent?.id : currentUser.id;

  const handleExport = async () => {
    let allCalls = await db.calls.toArray();
    if (targetAgentId) {
      allCalls = allCalls.filter(c => c.agent_id === targetAgentId);
    }
    if (allCalls.length === 0) return;
    
    const headers = ['Date', 'Time', 'Status', 'Hour', 'Weekday', 'Month', 'Year'];
    const csvContent = [
      headers.join(','),
      ...allCalls.map(c => [
        c.date,
        format(new Date(c.timestamp), 'HH:mm:ss'),
        c.status,
        c.hour,
        c.weekday,
        c.month,
        c.year
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `agentflow-export-${targetAgentId}-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const data = useLiveQuery(async () => {
    let allCalls = await db.calls.toArray();
    if (targetAgentId) {
      allCalls = allCalls.filter(c => c.agent_id === targetAgentId);
    }
    
    const tzPrimary = 'Asia/Manila';
    const tzSecondary = 'America/Chicago';

    // Process Dual Timezone Hours (Bucket by Manila Hour)
    const dualHourCounts = new Array(24).fill(0).map((_, i) => ({ 
      phHour: i, 
      phLabel: i > 12 ? `${i-12}PM` : i === 0 ? '12AM' : i === 12 ? '12PM' : `${i}AM`,
      chicagoLabel: '', 
      successes: 0, 
      total: 0,
      rate: 0
    }));

    // Focus Window: 4 AM (4) to 9 AM (9) Manila Time
    const focusStats = { total: 0, successes: 0, bestHour: -1, bestHourSuccesses: -1, chicagoRange: '' };

    let totalSuccesses = 0;

    const currentChicagoMapping = new Map<number, string>();

    allCalls.forEach(call => {
      const phHourStr = formatInTimeZone(call.timestamp, tzPrimary, 'H');
      const chiHourLabel = formatInTimeZone(call.timestamp, tzSecondary, 'ha');
      const phHour = parseInt(phHourStr, 10);
      
      currentChicagoMapping.set(phHour, chiHourLabel);

      dualHourCounts[phHour].total++;
      if (call.status === 'SUCCESS') {
        dualHourCounts[phHour].successes++;
        totalSuccesses++;
      }

      // Track focus window
      if (phHour >= 4 && phHour <= 9) {
        focusStats.total++;
        if (call.status === 'SUCCESS') {
          focusStats.successes++;
        }
      }
    });

    const now = new Date();
    for (let i = 0; i < 24; i++) {
        if (!currentChicagoMapping.has(i)) {
            const dateStr = formatInTimeZone(now, tzPrimary, 'yyyy-MM-dd');
            const isoStr = `${dateStr}T${i.toString().padStart(2, '0')}:00:00+08:00`; 
            const d = new Date(isoStr);
            dualHourCounts[i].chicagoLabel = formatInTimeZone(d, tzSecondary, 'ha');
        } else {
            dualHourCounts[i].chicagoLabel = currentChicagoMapping.get(i)!;
        }
        dualHourCounts[i].rate = dualHourCounts[i].total > 0 ? (dualHourCounts[i].successes / dualHourCounts[i].total) * 100 : 0;
    }

    let maxFocus = -1;
    let bestFocusHour = -1;
    for(let i = 4; i <= 9; i++) {
      if (dualHourCounts[i].successes > maxFocus) {
        maxFocus = dualHourCounts[i].successes;
        bestFocusHour = i;
      }
    }
    focusStats.bestHour = bestFocusHour;
    focusStats.bestHourSuccesses = maxFocus;
    focusStats.chicagoRange = `${dualHourCounts[4].chicagoLabel} - ${dualHourCounts[9].chicagoLabel}`;

    const totalCalls = allCalls.length;
    const overallSuccessRate = totalCalls > 0 ? (totalSuccesses / totalCalls) * 100 : 0;

    const insights = [];
    if (focusStats.total > 0) {
      const frate = (focusStats.successes / focusStats.total) * 100;
      if (frate >= overallSuccessRate) {
        insights.push(`Your success rate in the PH 4AM-9AM Focus Window (${focusStats.chicagoRange} Chicago Time) is ${frate.toFixed(1)}%, beating your overall average.`);
      }
    }
    
    // identify best overall Chicago time
    const bestHourData = [...dualHourCounts].sort((a,b)=>b.successes - a.successes)[0];
    if (bestHourData && bestHourData.successes > 0) {
      insights.push(`You convert most consistently around ${bestHourData.chicagoLabel} Chicago Time (${bestHourData.phLabel} PH Time).`);
      
      const dateStr2 = formatInTimeZone(now, tzPrimary, 'yyyy-MM-dd');
      const isoStr2 = `${dateStr2}T${bestHourData.phHour.toString().padStart(2, '0')}:00:00+08:00`;
      const chiH = parseInt(formatInTimeZone(new Date(isoStr2), tzSecondary, 'H'), 10);
      const isBusinessHours = chiH >= 9 && chiH <= 17;

      if (isBusinessHours) {
         insights.push(`You perform best during Chicago business core hours.`);
      } else {
         insights.push(`Interestingly, you perform best outside standard Chicago business hours.`);
      }
    }

    return {
      dualHourCounts,
      focusStats,
      bestHourData,
      overallSuccessRate,
      insights,
      totalCalls,
      totalSuccesses
    };
  }, []);

  if (!data) return <div className="animate-pulse flex space-x-4"><div className="h-4 bg-zinc-800 rounded w-1/4"></div></div>;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-bg-card border border-white/10 p-3 rounded-lg shadow-xl min-w-[150px]">
          <div className="flex justify-between items-center mb-2 border-b border-white/10 pb-2">
            <div className="text-zinc-300 text-xs font-bold">{point.phLabel} PH</div>
            <div className="text-xs font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>{point.chicagoLabel} CHI</div>
          </div>
          <div className="flex flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">Successes</span>
              <span className="font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>{point.successes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">Total Actions</span>
              <span className="font-bold text-zinc-100">{point.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">Success Rate</span>
              <span className="font-bold text-green-400">{point.rate.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const DualXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const point = data.dualHourCounts.find((d: any) => d.phLabel === payload.value);
    if (!point) return null;
    return (
      <g transform={`translate(${x},${y})`}>
        <text x={0} y={0} dy={16} textAnchor="middle" fill="#a1a1aa" fontSize={11}>{point.phLabel}</text>
        <text x={0} y={0} dy={30} textAnchor="middle" fill={STATUS_COLORS.SUCCESS} fontSize={10} opacity={0.8}>{point.chicagoLabel}</text>
      </g>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mt-2">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">Timezone Momentum</h2>
          <p className="text-zinc-500 text-sm">Philippines (PH) to Chicago (CHI) Call Mapping</p>
        </div>
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 bg-white/5 backdrop-blur-md hover:bg-white/10 border border-white/10 px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
      </header>

      {/* Focus Window Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div 
          className="backdrop-blur-md rounded-3xl p-6 relative overflow-hidden bg-opacity-10"
          style={{ backgroundColor: `${STATUS_COLORS.SUCCESS}1A`, borderColor: `${STATUS_COLORS.SUCCESS}33`, borderWidth: '1px' }}
        >
          <div className="absolute top-0 right-0 p-6 opacity-10" style={{ color: STATUS_COLORS.SUCCESS }}>
            <Focus className="w-24 h-24" />
          </div>
          <h3 className="text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-2" style={{ color: STATUS_COLORS.SUCCESS }}>
            Focus Window (4AM - 9AM PH)
          </h3>
          <div className="text-3xl font-bold text-white mb-1">
            {data.focusStats.chicagoRange || '--'} <span className="text-sm font-normal" style={{ color: STATUS_COLORS.SUCCESS }}>CHI</span>
          </div>
          <div className="text-sm mt-4 flex justify-between items-end pr-4" style={{ color: STATUS_COLORS.SUCCESS, opacity: 0.8 }}>
            <div>
               <p className="text-xs uppercase tracking-widest font-semibold opacity-70">Success Rate</p>
               <p className="text-xl font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>
                 {data.focusStats.total > 0 ? (data.focusStats.successes / data.focusStats.total * 100).toFixed(1) : 0}%
               </p>
            </div>
            <div>
               <p className="text-xs uppercase tracking-widest font-semibold opacity-70">Best Hour</p>
               <p className="text-xl font-bold" style={{ color: STATUS_COLORS.SUCCESS }}>
                 {data.focusStats.bestHour >= 0 ? data.dualHourCounts[data.focusStats.bestHour]?.chicagoLabel : '--'}
               </p>
            </div>
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-white">
            <Globe2 className="w-24 h-24" />
          </div>
          <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
            Global Peak Conversion
          </h3>
          <div className="text-3xl font-bold text-zinc-100 mb-1">
            {data.bestHourData?.chicagoLabel || '--'} <span className="text-sm font-normal text-zinc-500">CHI</span>
          </div>
          <div className="text-zinc-500 text-sm mt-4">
            Matches {data.bestHourData?.phLabel || '--'} Manila Time.
            You scored {data.bestHourData?.successes || 0} successes during this window.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* Dual Timeline Chart */}
        <section className="lg:col-span-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 flex flex-col h-[400px]">
          <h3 className="text-xs font-bold uppercase tracking-widest mb-4 flex justify-between items-center" style={{ color: STATUS_COLORS.SUCCESS }}>
            <span>Dual Timezone Performance</span>
            <span className="text-[10px] px-2 py-1 rounded" style={{ backgroundColor: `${STATUS_COLORS.SUCCESS}1A`, color: STATUS_COLORS.SUCCESS }}>PH Time (Top) vs Chicago Time (Bottom)</span>
          </h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dualHourCounts} margin={{ top: 10, right: 0, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="phLabel" stroke="#52525b" axisLine={false} tickLine={false} tick={<DualXAxisTick />} interval={1} />
                <YAxis stroke="#52525b" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#27272a', opacity: 0.4 }} content={<CustomTooltip />} />
                <Bar dataKey="successes" fill={STATUS_COLORS.SUCCESS} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Smart Insights List */}
        <section className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-zinc-100 text-zinc-900 p-5 rounded-3xl flex-1 shadow-xl flex flex-col justify-center">
             <h3 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3">Timezone Insights</h3>
             {data.insights.length > 0 ? (
                <div className="space-y-4">
                  {data.insights.map((insight, i) => (
                    <p key={i} className="text-sm font-semibold leading-relaxed">
                      {insight}
                    </p>
                  ))}
                </div>
             ) : (
                <p className="text-sm font-semibold leading-relaxed">Log more calls to generate insights.</p>
             )}
          </div>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-3xl flex flex-col justify-end min-h-[120px]">
            <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Momentum Goal</h3>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-white">{data.totalSuccesses}</span>
              <div className="h-2 flex-1 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full" style={{ backgroundColor: STATUS_COLORS.SUCCESS, width: `${Math.min((data.totalSuccesses/50)*100, 100)}%`}}></div>
              </div>
            </div>
          </div>
        </section>
      </div>

    </div>
  );
}
