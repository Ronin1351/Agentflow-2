import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useGlobalPalette, PALETTES } from '../store-palette';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setError(error.message);
    } else {
      setMessage('Password reset link sent! Check your email.');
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
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">AgentFlow</h1>
        </div>

        <h2 className="text-xl font-bold mb-6 text-center">Reset Password</h2>

        {error && <div className="bg-red-500/20 text-red-400 p-3 rounded mb-4 text-sm font-medium border border-red-500/50">{error}</div>}
        {message && <div className="bg-emerald-500/20 text-emerald-400 p-3 rounded mb-4 text-sm font-medium border border-emerald-500/50">{message}</div>}

        <form onSubmit={handleReset} className="space-y-4">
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-white transition-all shadow-neumo"
            style={{ backgroundColor: STATUS_COLORS.SUCCESS }}
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-6 text-center text-zinc-400 text-sm">
          Remembered your password?{' '}
          <Link to="/login" className="font-bold hover:underline" style={{ color: STATUS_COLORS.SUCCESS }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
