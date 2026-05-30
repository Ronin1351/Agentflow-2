import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useGlobalPalette, PALETTES } from '../store-palette';
import { db } from '../db';
import { useSessionStore } from '../useSessionStore';

export default function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'agent' | 'supervisor'>('agent');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const navigate = useNavigate();
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Mock mode
    if ((import.meta as any).env.VITE_SUPABASE_URL === 'https://mock.supabase.co' || !(import.meta as any).env.VITE_SUPABASE_URL) {
      db.users.put({
        id: `mock-${Date.now()}`,
        first_name: firstName,
        last_name: lastName,
        role: role
      });
      useSessionStore.getState().setCurrentUser({
        id: `mock-${Date.now()}`,
        first_name: firstName,
        last_name: lastName,
        role: role,
        email
      });
      navigate(role === 'supervisor' ? '/supervisor/dashboard' : '/');
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          role: role
        }
      }
    });

    if (error) {
      setError(error.message);
    } else {
      if (data.user) {
        // Write to dexie local table just in case supabase trigger is missing
        await db.users.put({
          id: data.user.id,
          first_name: firstName,
          last_name: lastName,
          role: role
        });
      }
      navigate(role === 'supervisor' ? '/supervisor/dashboard' : '/');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center p-4 text-zinc-100 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none opacity-20" style={{ backgroundColor: STATUS_COLORS.SUCCESS }}></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none opacity-20" style={{ backgroundColor: STATUS_COLORS.MESSAGE }}></div>

      <div className="w-full max-w-md bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-white/10 shadow-neumo z-10">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center opacity-90" style={{ backgroundColor: `${STATUS_COLORS.SUCCESS}33`, color: STATUS_COLORS.SUCCESS }}>
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">AgentFlow</h1>
        </div>

        <h2 className="text-xl font-bold mb-6 text-center">Create Account</h2>

        {error && <div className="bg-red-500/20 text-red-400 p-3 rounded mb-4 text-sm font-medium border border-red-500/50">{error}</div>}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">First Name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'agent' | 'supervisor')}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
            >
              <option value="agent">Agent</option>
              <option value="supervisor">Supervisor</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 rounded-xl font-bold text-white transition-all shadow-neumo"
            style={{ backgroundColor: STATUS_COLORS.SUCCESS }}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="mt-6 text-center text-zinc-400 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="font-bold hover:underline" style={{ color: STATUS_COLORS.SUCCESS }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
