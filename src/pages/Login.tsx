import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useGlobalPalette, PALETTES } from '../store-palette';

export default function Login() {
  const [email, setEmail] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [paletteKey] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[paletteKey];

  useEffect(() => {
    const savedEmail = localStorage.getItem('agentflow_saved_email');
    const savedPassword = localStorage.getItem('agentflow_saved_password');
    const savedRemember = localStorage.getItem('agentflow_remember_me') === 'true';

    if (savedRemember) {
      setRememberMe(true);
      if (savedEmail) setEmail(savedEmail);
      if (savedPassword) setPassword(savedPassword);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (rememberMe) {
      localStorage.setItem('agentflow_saved_email', email);
      localStorage.setItem('agentflow_saved_password', password);
      localStorage.setItem('agentflow_remember_me', 'true');
    } else {
      localStorage.removeItem('agentflow_saved_email');
      localStorage.removeItem('agentflow_saved_password');
      localStorage.removeItem('agentflow_remember_me');
    }
    
    // Check if auth is mocked
    if ((import.meta as any).env.VITE_SUPABASE_URL === 'https://mock.supabase.co' || !(import.meta as any).env.VITE_SUPABASE_URL) {
      // Create a mock user session for preview limits
      const { useSessionStore } = await import('../useSessionStore');
      const isSupervisor = email.toLowerCase() === 'admin' || email.toLowerCase().includes('sup');
      useSessionStore.getState().setCurrentUser({
        id: isSupervisor ? 'sup-1' : 'agent-login',
        first_name: isSupervisor ? 'Admin' : 'Test',
        last_name: isSupervisor ? 'Supervisor' : 'Agent',
        role: isSupervisor ? 'supervisor' : 'agent',
        email
      });
      navigate(isSupervisor ? '/supervisor/dashboard' : '/');
      return;
    }

    // Treat 'admin' as a mock bypass even in real supabase for convenience of this task?
    // User requested "allow later to change if needed", so maybe they will use real emails.
    // If they type a legitimate email, supabase auth triggers
    let loginEmail = email;
    if (loginEmail === 'admin') loginEmail = 'admin@agentflow.com'; // alias to bypass email validator if Supabase demands one, or let supabase complain.

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (error) {
      setError(error.message);
    } else {
      // The auth listener will pick this up and redirect if needed
      // but we can manually route based on metadata.
      const role = data?.user?.user_metadata?.role;
      if (role === 'supervisor') {
        navigate('/supervisor/dashboard');
      } else {
        navigate('/');
      }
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
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">AgentFlow</h1>
        </div>

        <h2 className="text-xl font-bold mb-6 text-center">Sign In</h2>

        {error && <div className="bg-red-500/20 text-red-400 p-3 rounded mb-4 text-sm font-medium border border-red-500/50">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Username or Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-neumo-inset"
              placeholder="admin"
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
              placeholder="••••••••"
            />
          </div>

          <div className="flex justify-between items-center">
            <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-white/10 bg-black/20 accent-emerald-500"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-sm hover:underline" style={{ color: STATUS_COLORS.SUCCESS }}>
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-white transition-all shadow-neumo"
            style={{ backgroundColor: STATUS_COLORS.SUCCESS }}
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-zinc-400 text-sm">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold hover:underline" style={{ color: STATUS_COLORS.SUCCESS }}>
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
