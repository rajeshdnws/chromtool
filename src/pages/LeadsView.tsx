import { useState } from 'react';
import { Download, CheckSquare, Square as SquareOutline, Filter, ChevronDown, MessageSquareOff, MessageSquare, CloudUpload, Loader2, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import type { Lead } from '../types';

export function LeadsView({ leads, selectedLeads, setSelectedLeads, status }: any) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const handleDeleteLeads = (mapUrlsToDelete: string[]) => {
    if (mapUrlsToDelete.length === 0) return;
    chrome.runtime.sendMessage({ type: 'DELETE_LEADS', mapUrls: mapUrlsToDelete });
    const newSelected = new Set(selectedLeads);
    mapUrlsToDelete.forEach(u => newSelected.delete(u));
    setSelectedLeads(newSelected);
  };

  const filterLeads = (list: Lead[]) => {
    return list.filter(l => {
      if (activeFilter === 'high_opp') return l.opportunityLevel === 'High Priority Prospect';
      if (activeFilter === 'poor_seo') return (l.seoScore !== undefined && l.seoScore < 60);
      if (activeFilter === 'slow') return (l.speedScore !== undefined && l.speedScore < 60);
      if (activeFilter === 'not_mobile') return (l.mobileScore !== undefined && l.mobileScore < 60);
      if (activeFilter === 'no_whatsapp') return (!l.whatsappNumbers || l.whatsappNumbers.length === 0);
      if (activeFilter === 'missing_chatbot') return (l.chatbotDetected === false);
      if (activeFilter === 'missing_ai_bot') return (l.chatbotType !== 'AI Chatbot');
      if (activeFilter === 'basic_chat_only') return (l.chatbotDetected === true && l.chatbotType !== 'AI Chatbot');
      return true;
    });
  };

  const displayedLeads = filterLeads(leads);

  const toggleSelectAll = () => {
    if (selectedLeads.size === displayedLeads.length) setSelectedLeads(new Set());
    else setSelectedLeads(new Set(displayedLeads.map((l: Lead) => l.mapUrl)));
  };

  const toggleLead = (url: string) => {
    const newSet = new Set(selectedLeads);
    if (newSet.has(url)) newSet.delete(url);
    else newSet.add(url);
    setSelectedLeads(newSet);
  };

  const getExportData = () => {
    const toExport = selectedLeads.size > 0 ? leads.filter((l: Lead) => selectedLeads.has(l.mapUrl)) : displayedLeads;
    return toExport.map((l: any) => ({
      name: l.name,
      category: l.category,
      rating: l.rating,
      reviews: l.reviews,
      phone: l.phone,
      address: l.address,
      website: l.website,
      mapUrl: l.mapUrl,
      emails: l.emails?.join(', ') || '',
      whatsappNumbers: l.whatsappNumbers?.join(', ') || '',
      facebook: l.socialLinks?.facebook || '',
      instagram: l.socialLinks?.instagram || '',
      linkedin: l.socialLinks?.linkedin || '',
      twitter: l.socialLinks?.twitter || '',
      websiteScore: l.websiteScore ?? '',
      opportunityScore: l.audit?.opportunityScore ?? '',
      opportunityLevel: l.opportunityLevel || '',
      seoScore: l.seoScore ?? '',
      designScore: l.designScore ?? '',
      mobileScore: l.mobileScore ?? '',
      conversionScore: l.conversionScore ?? '',
      speedScore: l.speedScore ?? '',
      detectedTechnology: l.detectedTechnology || '',
      websiteIssues: l.websiteIssues?.join('; ') || '',
      aiRecommendations: l.aiRecommendations?.join('; ') || '',
      auditDate: l.auditDate ? new Date(l.auditDate).toISOString().split('T')[0] : '',
      screenshotUrl: l.audit?.screenshotUrl || '',
      chatbotDetected: l.chatbotDetected ? 'Yes' : 'No',
      chatbotType: l.chatbotType || 'None',
      chatbotScore: l.chatbotScore ?? '',
      chatbotRecommendation: l.chatbotRecommendation || '',
      error: l.error || ''
    }));
  };

  const handleExportCsv = () => {
    const data = getExportData();
    if (data.length === 0) return;
    const csv = Papa.unparse(data);
    downloadFile(csv, 'text/csv', `leads_export_${Date.now()}.csv`);
    setShowExportMenu(false);
  };

  const handleExportJson = () => {
    const data = getExportData();
    if (data.length === 0) return;
    downloadFile(JSON.stringify(data, null, 2), 'application/json', `leads_export_${Date.now()}.json`);
    setShowExportMenu(false);
  };

  const handleExportExcel = () => {
    const data = getExportData();
    if (data.length === 0) return;
    const headers = Object.keys(data[0]);
    const tsvContent = [
      headers.join('\t'),
      ...data.map((row: any) => headers.map(h => `"${String(row[h] || '').replace(/"/g, '""')}"`).join('\t'))
    ].join('\n');
    
    downloadFile('\uFEFF' + tsvContent, 'application/vnd.ms-excel', `leads_export_${Date.now()}.xls`);
    setShowExportMenu(false);
  };

  const downloadFile = (content: string, type: string, filename: string) => {
    const blob = new Blob([content], { type: `${type};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.setAttribute('download', filename);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const filterPills = [
    { id: 'all', label: 'All Leads' },
    { id: 'high_opp', label: '🔥 High Opportunity' },
    { id: 'missing_chatbot', label: '🤖 Missing Chatbot' },
    { id: 'missing_ai_bot', label: '🧠 Missing AI Chatbot' },
    { id: 'basic_chat_only', label: '💬 Basic Live Chat Only' },
    { id: 'poor_seo', label: '📉 Poor SEO' },
    { id: 'slow', label: '🐢 Slow Sites' },
    { id: 'not_mobile', label: '📱 Non-Mobile' },
    { id: 'no_whatsapp', label: '🟢 No WhatsApp' }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col font-sans">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">AI Agency Prospector</h2>
          <p className="text-slate-500 mt-1">{displayedLeads.length} leads matching filter ({leads.length} total).</p>
        </div>
        <div className="flex items-center space-x-3">
          {selectedLeads.size > 0 && (
            <button
              onClick={() => handleDeleteLeads(Array.from(selectedLeads))}
              className="flex items-center px-4 py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl font-bold transition-all shadow-sm cursor-pointer gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Delete ({selectedLeads.size})
            </button>
          )}
          <button
            onClick={() => chrome.runtime.sendMessage({ type: 'CLEAR_DATA' })}
            disabled={status === 'EXTRACTING'}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-semibold transition-all shadow-sm cursor-pointer"
          >
            Clear Current
          </button>
          
          <button
            onClick={async () => {
              const toSync = selectedLeads.size > 0 ? leads.filter((l: Lead) => selectedLeads.has(l.mapUrl)) : displayedLeads;
              if (toSync.length === 0) return;
              setIsSyncing(true);
              setSyncMessage('');
              try {
                const res = await fetch('http://localhost:4000/api/leads/extension-sync', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ leads: toSync })
                });
                if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
                const result = await res.json();
                setSyncMessage(`✅ Synced ${result.data?.inserted ?? result.inserted ?? toSync.length} leads to CRM!`);
                setTimeout(() => setSyncMessage(''), 6000);
              } catch (err: any) {
                setSyncMessage(`❌ Sync Failed: Make sure CRM backend is running on port 4000.`);
                setTimeout(() => setSyncMessage(''), 8000);
              } finally {
                setIsSyncing(false);
              }
            }}
            disabled={displayedLeads.length === 0 || isSyncing}
            className="flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md hover:shadow-lg disabled:opacity-50 transition-all cursor-pointer gap-2"
            title="Push scraped leads directly into your VidyaPilot CRM Backend"
          >
            {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
            {isSyncing ? 'Syncing...' : 'Sync to CRM'}
          </button>

          {syncMessage && (
            <span className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-900 text-white animate-fade-in shadow-md">
              {syncMessage}
            </span>
          )}

          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={displayedLeads.length === 0}
              className="flex items-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-md hover:shadow-lg disabled:opacity-50 transition-all cursor-pointer gap-2"
            >
              <Download className="w-4 h-4" />
              Export {selectedLeads.size > 0 ? `Selected (${selectedLeads.size})` : 'Filtered'}
              <ChevronDown className="w-4 h-4" />
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                <button onClick={handleExportCsv} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium cursor-pointer">
                  📊 Export as CSV
                </button>
                <button onClick={handleExportExcel} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium cursor-pointer">
                  📗 Export as Excel (.xls)
                </button>
                <button onClick={handleExportJson} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium cursor-pointer">
                  📦 Export as JSON
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Filter Pills */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-none">
        <Filter className="w-4 h-4 text-slate-400 mr-1 flex-shrink-0" />
        {filterPills.map(p => (
          <button
            key={p.id}
            onClick={() => setActiveFilter(p.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer ${
              activeFilter === p.id
                ? 'bg-slate-900 text-white shadow-md scale-105'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-sm">
        <div className="overflow-auto flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 text-slate-600 font-bold">
              <tr>
                <th className="p-4 w-10">
                  <button onClick={toggleSelectAll} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    {selectedLeads.size === displayedLeads.length && displayedLeads.length > 0 ? <CheckSquare className="w-5 h-5 text-blue-600" /> : <SquareOutline className="w-5 h-5" />}
                  </button>
                </th>
                <th className="p-4">Business Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Email ID</th>
                <th className="p-4">Address</th>
                <th className="p-4">Website</th>
                <th className="p-4 text-center">Chatbot Status</th>
                <th className="p-4">Chatbot Type</th>
                <th className="p-4">Chatbot Opportunity</th>
                <th className="p-4 text-center">Quality</th>
                <th className="p-4">Detected Issues</th>
                <th className="p-4 text-center w-12">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedLeads.map((l: any, i: number) => {
                const hasBot = l.chatbotDetected;
                const botType = l.chatbotType || 'None';
                
                let botOppBadge = <span className="text-slate-400 text-xs">Optimized</span>;
                if (!hasBot) {
                  botOppBadge = <span className="px-2.5 py-1 rounded-full text-xs bg-red-100 text-red-700 font-extrabold border border-red-200 animate-pulse">+15 pts · Hot Pitch</span>;
                } else if (botType !== 'AI Chatbot') {
                  botOppBadge = <span className="px-2.5 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800 font-bold border border-yellow-200">Upgrade to AI Bot</span>;
                }

                return (
                <tr key={i} className="hover:bg-blue-50/40 transition-colors">
                  <td className="p-4">
                    <button onClick={() => toggleLead(l.mapUrl)} className="cursor-pointer">
                      {selectedLeads.has(l.mapUrl) ? <CheckSquare className="w-5 h-5 text-blue-600" /> : <SquareOutline className="w-5 h-5 text-slate-300 hover:text-slate-400" />}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-slate-900">{l.name}</div>
                    <div className="text-xs text-slate-400">{l.category}</div>
                  </td>
                  <td className="p-4 text-sm font-semibold text-slate-700 whitespace-nowrap">
                    {l.phone ? `📞 ${l.phone}` : <span className="text-slate-300 text-xs italic">No Phone</span>}
                  </td>
                  <td className="p-4 text-sm font-medium text-slate-700 max-w-[180px] truncate">
                    {l.emails && l.emails.length > 0 ? (
                      <span title={l.emails.join(', ')}>📧 {l.emails[0]}</span>
                    ) : <span className="text-slate-300 text-xs italic">No Email</span>}
                  </td>
                  <td className="p-4 text-xs text-slate-600 max-w-[200px] truncate" title={l.address}>
                    {l.address ? `📍 ${l.address}` : <span className="text-slate-300 italic">No Address</span>}
                  </td>
                  <td className="p-4 max-w-[200px] truncate">
                    {l.website ? (
                      <a href={l.website} target="_blank" rel="noreferrer" title={l.website} className="text-blue-600 hover:underline text-xs font-semibold block truncate">
                        🌐 {l.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                      </a>
                    ) : <span className="text-slate-300 text-xs italic">No Site</span>}
                  </td>
                  <td className="p-4 text-center">
                    {hasBot ? (
                      <span className="inline-flex items-center text-emerald-600 font-bold text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-rose-600 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 gap-1">
                        <MessageSquareOff className="w-3.5 h-3.5" /> Missing
                      </span>
                    )}
                  </td>
                  <td className="p-4 font-semibold text-slate-700 text-xs">
                    {botType}
                  </td>
                  <td className="p-4">
                    {botOppBadge}
                  </td>
                  <td className="p-4 text-center font-extrabold text-slate-700">
                    {l.websiteScore !== undefined ? `${l.websiteScore}/100` : '—'}
                  </td>
                  <td className="p-4 max-w-xs truncate text-slate-500 text-xs" title={l.chatbotRecommendation || l.aiRecommendations?.join('\n')}>
                    {l.websiteIssues?.join(' · ') || 'None Detected'}
                  </td>
                  <td className="p-4 text-center">
                    <button onClick={() => handleDeleteLeads([l.mapUrl])} title="Remove row" className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer">
                      <Trash2 className="w-4 h-4 mx-auto" />
                    </button>
                  </td>
                </tr>
              )})}
              {displayedLeads.length === 0 && (
                <tr>
                  <td colSpan={12} className="p-12 text-center text-slate-400 font-medium">
                    No leads matching the selected filter. Try switching to "All Leads".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
