import { useState, useEffect } from 'react';
import { db } from '../db';
import { Save, Download, Sun, Moon, Palette } from 'lucide-react';
import { useGlobalPalette, PaletteType } from '../store-palette';

import { PALETTES } from '../store-palette';

export default function Settings() {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [loading, setLoading] = useState(false);
  const [palette, setPalette] = useGlobalPalette();
  const STATUS_COLORS = PALETTES[palette];

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleExport = async () => {
    try {
      const calls = await db.calls.toArray();
      const appointments = await db.appointments.toArray();
      const data = JSON.stringify({ calls, appointments }, null, 2);
      
      const blob = new Blob([data], { type: 'application/json' });
      
      if ('showSaveFilePicker' in window) {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: `agentflow-backup-${new Date().toISOString().slice(0, 10)}.json`,
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        alert('File saved successfully!');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `agentflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error("Export Error: ", err);
        alert('Failed to export data.');
      }
    }
  };

  const handleImport = async () => {
    try {
      let file: File;
      if ('showOpenFilePicker' in window) {
        const [fileHandle] = await (window as any).showOpenFilePicker({
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          }],
        });
        file = await fileHandle.getFile();
      } else {
        file = await new Promise((resolve, reject) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'application/json';
          input.onchange = (e) => {
            const target = e.target as HTMLInputElement;
            if (target.files && target.files.length > 0) resolve(target.files[0]);
            else reject(new Error('No file selected'));
          };
          input.click();
        });
      }

      setLoading(true);
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.calls && Array.isArray(data.calls)) {
        await db.calls.clear();
        await db.calls.bulkAdd(data.calls);
      }
      
      if (data.appointments && Array.isArray(data.appointments)) {
        await db.appointments.clear();
        await db.appointments.bulkAdd(data.appointments);
      }

      alert('Data imported successfully!');
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error("Import Error: ", err);
        alert('Failed to import data: Invalid file format.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mt-2 hover:animate-none">
      <header>
        <h2 className="text-3xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">Settings</h2>
        <p className="text-zinc-500 text-sm">Manage app settings and your data.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 flex flex-col gap-8">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: STATUS_COLORS.SUCCESS }}>Appearance</h3>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setTheme('dark')}
                className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${theme === 'dark' ? 'text-white' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
                style={theme === 'dark' ? { borderColor: STATUS_COLORS.SUCCESS, backgroundColor: `${STATUS_COLORS.SUCCESS}1A` } : {}}
              >
                <Moon className="w-6 h-6" />
                <span className="text-sm font-semibold">Dark Mode</span>
              </button>

              <button
                onClick={() => setTheme('light')}
                className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${theme === 'light' ? 'text-white' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
                style={theme === 'light' ? { borderColor: STATUS_COLORS.SUCCESS, backgroundColor: `${STATUS_COLORS.SUCCESS}1A` } : {}}
              >
                <Sun className="w-6 h-6" />
                <span className="text-sm font-semibold">Light Mode</span>
              </button>
            </div>
          </div>
          
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: STATUS_COLORS.SUCCESS }}>Color Palette</h3>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setPalette('default')}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${palette === 'default' ? 'border-orange-500 bg-orange-500/10 text-white' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-3">
                  <Palette className="w-5 h-5" style={{ color: PALETTES.default.SUCCESS }} />
                  <span className="text-sm font-semibold">Default (Original)</span>
                </div>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.default.SUCCESS }}></div>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.default.INTERESTED }}></div>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.default.MESSAGE }}></div>
                </div>
              </button>

              <button
                onClick={() => setPalette('modern')}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${palette === 'modern' ? 'border-emerald-500 bg-emerald-500/10 text-white' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-3">
                  <Palette className="w-5 h-5" style={{ color: PALETTES.modern.SUCCESS }} />
                  <span className="text-sm font-semibold">Modern Hue</span>
                </div>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.modern.SUCCESS }}></div>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.modern.INTERESTED }}></div>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PALETTES.modern.MESSAGE }}></div>
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10">
          <h3 className="text-xs font-bold uppercase tracking-widest mb-6" style={{ color: STATUS_COLORS.SUCCESS }}>Data Management</h3>
          
          <div className="space-y-4">
            <button
              onClick={handleExport}
              disabled={loading}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10 font-bold py-3 px-4 rounded-xl transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              Export Data to JSON
            </button>

            <button
              onClick={handleImport}
              disabled={loading}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10 font-bold py-3 px-4 rounded-xl transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              {loading ? 'Importing...' : 'Import Data from JSON'}
            </button>
            <p className="text-xs text-zinc-500 text-center">Importing will overwrite existing data.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
