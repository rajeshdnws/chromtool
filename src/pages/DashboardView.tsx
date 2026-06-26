import { useMemo } from 'react';
import { Play, Square } from 'lucide-react';
import type { Lead } from '../types';
import { Widget } from '../components/Widget';

export function DashboardView({ status, leads, emailsDiscovered, queueLength, keyword, setKeyword }: any) {
  const isScrapingEmails = queueLength > 0;
  
  const handleStart = async () => {
    if (!keyword.trim()) {
      alert('Please enter a search keyword for history tracking.');
      return;
    }
    const tabs = await chrome.tabs.query({ url: '*://*.google.com/maps/*' });
    if (tabs && tabs.length > 0) {
      chrome.runtime.sendMessage({ type: 'START_EXTRACTION', keyword });
    } else {
      alert('Please open a Google Maps search results page to start extraction.');
    }
  };

  const handleStop = () => chrome.runtime.sendMessage({ type: 'STOP_EXTRACTION' });

  const hotLeads = useMemo(() => leads.filter((l: Lead) => l.emails && l.emails.length > 0 && l.phone), [leads]);
  const whatsappFound = useMemo(() => leads.filter((l: Lead) => l.whatsappNumbers && l.whatsappNumbers.length > 0).length, [leads]);
  const websitesFound = useMemo(() => leads.filter((l: Lead) => l.website).length, [leads]);
  const failedScrapes = useMemo(() => leads.filter((l: Lead) => l.error).length, [leads]);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
          <p className="text-slate-500">Real-time overview of your extraction process.</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <input 
            type="text" 
            placeholder="Search Keyword (e.g. Plumbers NYC)" 
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 outline-none"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            disabled={status !== 'IDLE'}
          />
          {status !== 'EXTRACTING' ? (
            <button onClick={handleStart} className="flex items-center px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-md transition-all text-sm">
              <Play className="w-4 h-4 mr-2" /> Start
            </button>
          ) : (
            <button onClick={handleStop} className="flex items-center px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold shadow-md transition-all text-sm">
              <Square className="w-4 h-4 mr-2 fill-current" /> Stop
            </button>
          )}
        </div>
      </div>

      {status !== 'IDLE' && (
        <div className="mb-8 p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
             <span className="relative flex h-3 w-3">
              {status === 'EXTRACTING' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${status === 'EXTRACTING' ? 'bg-blue-500' : 'bg-slate-400'}`}></span>
            </span>
            <span className="font-semibold text-blue-900">{status === 'EXTRACTING' ? 'Extraction in progress...' : 'Extraction completed.'}</span>
          </div>
          {isScrapingEmails && (
            <div className="text-sm text-blue-700 font-medium flex items-center">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2"></div>
              {queueLength} websites in email discovery queue
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        <Widget title="Total Leads" value={leads.length} color="blue" />
        <Widget title="Websites Found" value={websitesFound} color="slate" />
        <Widget title="Hot Leads" value={hotLeads.length} color="orange" />
        <Widget title="Emails Discovered" value={emailsDiscovered} color="indigo" />
        <Widget title="WhatsApp Numbers" value={whatsappFound} color="emerald" />
        {failedScrapes > 0 && <Widget title="Failed Sites" value={failedScrapes} color="red" />}
      </div>
    </div>
  );
}
