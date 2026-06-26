import { useState, useEffect } from 'react';
import { getSettings, saveSettings, defaultSettings } from '../storage';
import type { Settings } from '../types';

export function SettingsView() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Settings</h2>
      
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Crawl Delay (ms)</label>
          <input type="number" value={settings.crawlDelay} onChange={e => setSettings({...settings, crawlDelay: Number(e.target.value)})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 outline-none"/>
          <p className="text-xs text-slate-500 mt-1">Time to wait between scrolling Google Maps results.</p>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Auto Stop Limit (Leads)</label>
          <input type="number" value={settings.autoStopLimit} onChange={e => setSettings({...settings, autoStopLimit: Number(e.target.value)})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 outline-none"/>
          <p className="text-xs text-slate-500 mt-1">Automatically stop extraction after this many leads.</p>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Export Format</label>
          <select value={settings.exportFormat} onChange={e => setSettings({...settings, exportFormat: e.target.value as any})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 outline-none">
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Email Discovery Depth</label>
          <select value={settings.emailDepth} onChange={e => setSettings({...settings, emailDepth: e.target.value as any})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 outline-none">
            <option value="homepage">Homepage Only</option>
            <option value="deep">Deep Crawl (up to 3 pages)</option>
          </select>
          <p className="text-xs text-slate-500 mt-1">Deep crawl finds more emails but takes longer.</p>
        </div>

        <button onClick={handleSave} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md transition-all mt-4">
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
