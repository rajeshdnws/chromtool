import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './pages/DashboardView';
import { LeadsView } from './pages/LeadsView';
import { HistoryView } from './pages/HistoryView';
import { SettingsView } from './pages/SettingsView';
import type { Lead, ExtractorStatus } from './types';

function App() {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
}

function AppContent() {
  const [status, setStatus] = useState<ExtractorStatus>('IDLE');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [emailsDiscovered, setEmailsDiscovered] = useState(0);
  const [queueLength, setQueueLength] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response: any) => {
      if (response) {
        setStatus(response.status);
        setLeads(response.leads || []);
        setEmailsDiscovered(response.emailsDiscovered || 0);
        setQueueLength(response.queueLength || 0);
        setKeyword(response.keyword || '');
      }
    });

    const messageListener = (msg: any) => {
      if (msg.type === 'STATE_UPDATED') {
        setStatus(msg.status);
        setLeads(msg.leads);
        setEmailsDiscovered(msg.emailsDiscovered);
        setQueueLength(msg.queueLength);
        setKeyword(msg.keyword);
      }
    };
    chrome.runtime.onMessage.addListener(messageListener);
    return () => chrome.runtime.onMessage.removeListener(messageListener);
  }, []);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <Routes>
          <Route path="/" element={<DashboardView status={status} leads={leads} emailsDiscovered={emailsDiscovered} queueLength={queueLength} keyword={keyword} setKeyword={setKeyword} />} />
          <Route path="/leads" element={<LeadsView leads={leads} selectedLeads={selectedLeads} setSelectedLeads={setSelectedLeads} status={status} />} />
          <Route path="/history" element={<HistoryView />} />
          <Route path="/settings" element={<SettingsView />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
