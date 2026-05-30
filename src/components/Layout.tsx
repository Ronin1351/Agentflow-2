import { Outlet, NavLink } from 'react-router-dom';
import { Home, BarChart2, Clock, CalendarDays, FileText, Settings as SettingsIcon, Users, XCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { useSessionStore } from '../useSessionStore';

const baseNavItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/analytics', icon: BarChart2, label: 'Insights' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
  { to: '/timeline', icon: Clock, label: 'Timeline' },
  { to: '/report', icon: FileText, label: 'End of Day' },
  { to: '/settings', icon: SettingsIcon, label: 'Settings' },
];

export default function Layout() {
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];
  const { currentUser, isImpersonating, activeAgent, clearActiveAgent } = useSessionStore();

  const navItems = [...baseNavItems];
  if (currentUser?.role === 'supervisor') {
    navItems.splice(1, 0, { to: '/supervisor/dashboard', icon: Users, label: 'Team Dashboard' });
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-zinc-900 text-zinc-100 relative overflow-hidden">
      {/* Decorative Background Mesh */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none opacity-20" style={{ backgroundColor: STATUS_COLORS.SUCCESS }}></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none opacity-20" style={{ backgroundColor: STATUS_COLORS.MESSAGE }}></div>

      {isImpersonating && activeAgent && (
        <div className="absolute top-0 left-0 right-0 z-50 bg-emerald-600 text-white font-bold text-sm px-4 py-2 flex items-center justify-center gap-4 shadow-xl">
          <span>Viewing Session: {activeAgent.first_name} {activeAgent.last_name}</span>
          <button 
            onClick={clearActiveAgent}
            className="flex items-center gap-1 bg-black/20 hover:bg-black/30 transition-colors px-2 py-1 rounded"
          >
            <XCircle className="w-4 h-4" /> Exit Session
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex flex-col w-64 border-r border-white/10 bg-white/5 backdrop-blur-md p-6 z-10 ${isImpersonating ? 'pt-16' : ''}`}>
        <div className="mb-10 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center opacity-90" style={{ backgroundColor: `${STATUS_COLORS.SUCCESS}33`, color: STATUS_COLORS.SUCCESS }}>
            <BarChart2 className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">AgentFlow</h1>
        </div>
        
        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium relative',
                  isActive
                    ? 'text-white bg-white/10 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div 
                      layoutId="active-indicator"
                      className="absolute left-0 top-0 bottom-0 w-1 rounded-r border-transparent" 
                      style={{ backgroundColor: STATUS_COLORS.SUCCESS }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        
        <div className="mt-auto flex flex-col gap-4">
          <button
            onClick={async () => {
              // Mock clear
              if ((import.meta as any).env.VITE_SUPABASE_URL === 'https://mock.supabase.co' || !(import.meta as any).env.VITE_SUPABASE_URL) {
                 const { useSessionStore } = await import('../useSessionStore');
                 useSessionStore.getState().setCurrentUser(null);
              } else {
                 await import('../lib/supabase').then(m => m.supabase.auth.signOut());
              }
            }}
            className="w-full text-left px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors hover:bg-white/5 rounded-xl font-medium"
          >
            Log Out
          </button>
          <div className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
            PRIVATE ANALYTICS
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 overflow-y-auto p-6 md:p-10 pb-24 md:pb-10 z-10 relative ${isImpersonating ? 'pt-16 md:pt-16' : ''}`}>
        <div className="max-w-7xl mx-auto h-full">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-bg-base/80 backdrop-blur-md border-t border-white/10 flex justify-around p-3 z-50 rounded-t-2xl shadow-2xl safe-area-bottom">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            style={({ isActive }) => ({ color: isActive ? STATUS_COLORS.SUCCESS : undefined })}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 p-2 transition-colors relative',
                isActive ? '' : 'text-zinc-500 hover:text-zinc-300'
              )
            }
          >
            <item.icon className="w-6 h-6" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
