import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSessions } from '../storage';
import type { Session } from '../types';

export function HistoryView() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    getSessions().then(setSessions);
  }, []);

  const handleResume = (session: Session) => {
    chrome.runtime.sendMessage({ type: 'LOAD_SESSION', session });
    navigate('/');
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Search History</h2>
      
      <div className="grid gap-4">
        {sessions.map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center hover:border-blue-200 transition-colors">
            <div>
              <h3 className="text-lg font-bold text-slate-800">{s.keyword}</h3>
              <p className="text-sm text-slate-500 mt-1">
                {new Date(s.date).toLocaleString()} &bull; {s.leadsCount} Leads
              </p>
            </div>
            <button onClick={() => handleResume(s)} className="px-5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold rounded-lg transition-colors">
              Reopen Session
            </button>
          </div>
        ))}
        {sessions.length === 0 && (
          <div className="text-center p-12 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-500">
            No history saved yet. Complete an extraction to save it.
          </div>
        )}
      </div>
    </div>
  );
}
