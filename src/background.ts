import { scrapeWebsite } from './services/emailScraper';
import { saveSession } from './storage';
import type { Session, Lead, ExtractorState } from './types';

let extractorState: ExtractorState = {
  status: 'IDLE',
  leads: [],
  emailsDiscovered: 0,
  keyword: ''
};

const emailQueue: string[] = [];
let isProcessingQueue = false;

// Open Google Maps when extension icon is clicked
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: 'https://www.google.com/maps' });
});

function broadcastState() {
  chrome.runtime.sendMessage({
    type: 'STATE_UPDATED',
    status: extractorState.status,
    leads: extractorState.leads,
    emailsDiscovered: extractorState.emailsDiscovered,
    queueLength: emailQueue.length,
    keyword: extractorState.keyword
  }).catch(() => {});
}

function escapeCsv(val: any) {
  if (!val) return '';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

async function finalizeSession() {
  if (extractorState.leads.length > 0) {
    const session: Session = {
      id: new Date().getTime().toString(),
      keyword: extractorState.keyword || 'Manual Search',
      date: Date.now(),
      leadsCount: extractorState.leads.length,
      data: extractorState.leads
    };
    await saveSession(session);

    // Automatically generate and download CSV
    const headers = ['Name', 'Category', 'Rating', 'Reviews', 'Phone', 'Address', 'Website', 'Map URL', 'Emails', 'WhatsApp', 'Facebook', 'Instagram', 'LinkedIn', 'Twitter', 'Website Score', 'Opportunity Score', 'Opportunity Level', 'SEO Score', 'Design Score', 'Mobile Score', 'Conversion Score', 'Speed Score', 'Detected Technology', 'Website Issues', 'AI Recommendations', 'Audit Date', 'Screenshot URL', 'Chatbot Detected', 'Chatbot Type', 'Chatbot Score', 'Chatbot Recommendation'];
    const rows = extractorState.leads.map(l => [
      escapeCsv(l.name),
      escapeCsv(l.category),
      escapeCsv(l.rating),
      escapeCsv(l.reviews),
      escapeCsv(l.phone),
      escapeCsv(l.address),
      escapeCsv(l.website),
      escapeCsv(l.mapUrl),
      escapeCsv(l.emails?.join(', ')),
      escapeCsv(l.whatsappNumbers?.join(', ')),
      escapeCsv(l.socialLinks?.facebook),
      escapeCsv(l.socialLinks?.instagram),
      escapeCsv(l.socialLinks?.linkedin),
      escapeCsv(l.socialLinks?.twitter),
      escapeCsv(l.websiteScore),
      escapeCsv(l.audit?.opportunityScore),
      escapeCsv(l.opportunityLevel),
      escapeCsv(l.seoScore),
      escapeCsv(l.designScore),
      escapeCsv(l.mobileScore),
      escapeCsv(l.conversionScore),
      escapeCsv(l.speedScore),
      escapeCsv(l.detectedTechnology),
      escapeCsv(l.websiteIssues?.join('; ')),
      escapeCsv(l.aiRecommendations?.join('; ')),
      escapeCsv(l.auditDate ? new Date(l.auditDate).toISOString().split('T')[0] : ''),
      escapeCsv(l.audit?.screenshotUrl),
      escapeCsv(l.chatbotDetected ? 'Yes' : 'No'),
      escapeCsv(l.chatbotType),
      escapeCsv(l.chatbotScore),
      escapeCsv(l.chatbotRecommendation)
    ].join(','));
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const dataUrl = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
    
    if (chrome.downloads) {
      chrome.downloads.download({
        url: dataUrl,
        filename: `leads_${Date.now()}.csv`,
        saveAs: false
      }).catch(err => console.error('Download failed:', err));
    } else {
      console.error('chrome.downloads API is not available. Please ensure the "downloads" permission is active and reload the extension.');
      chrome.tabs.create({ url: dataUrl });
    }
  }
}

// Generate a strong hash to detect duplicates
function getLeadHash(lead: Lead): string {
  return `${lead.name?.trim().toLowerCase()}-${lead.phone?.trim() || lead.website?.trim() || lead.mapUrl}`;
}

async function processEmailQueue() {
  if (isProcessingQueue) return;
  isProcessingQueue = true;

  while (emailQueue.length > 0) {
    const website = emailQueue.shift();
    if (!website) continue;

    broadcastState();

    try {
      const scrapeResult = await scrapeWebsite(website);
      let updated = false;
      
      extractorState.leads = extractorState.leads.map(lead => {
        if (lead.website === website) {
          updated = true;
          return {
            ...lead,
            emails: scrapeResult.emails,
            whatsappLinks: scrapeResult.whatsappLinks,
            whatsappNumbers: scrapeResult.whatsappNumbers,
            socialLinks: scrapeResult.socialLinks,
            error: scrapeResult.error,
            audit: scrapeResult.audit,
            websiteScore: scrapeResult.audit?.websiteScore,
            seoScore: scrapeResult.audit?.seoScore,
            designScore: scrapeResult.audit?.designScore,
            mobileScore: scrapeResult.audit?.mobileScore,
            conversionScore: scrapeResult.audit?.conversionScore,
            speedScore: scrapeResult.audit?.speedScore,
            detectedTechnology: scrapeResult.audit?.detectedTechnology,
            websiteIssues: scrapeResult.audit?.websiteIssues,
            aiRecommendations: scrapeResult.audit?.aiRecommendations,
            auditDate: scrapeResult.audit?.auditDate,
            opportunityLevel: scrapeResult.audit?.opportunityLevel,
            chatbotDetected: scrapeResult.audit?.chatbotDetected,
            chatbotType: scrapeResult.audit?.chatbotType,
            chatbotScore: scrapeResult.audit?.chatbotScore,
            chatbotRecommendation: scrapeResult.audit?.chatbotRecommendation
          };
        }
        return lead;
      });

      if (updated && scrapeResult.emails.length > 0) {
        extractorState.emailsDiscovered += scrapeResult.emails.length;
      }
      if (updated) broadcastState();
    } catch (err: any) {
      // Mark error on lead
      extractorState.leads = extractorState.leads.map(lead => {
        if (lead.website === website) {
          return { ...lead, error: err.message || 'Unknown processing error' };
        }
        return lead;
      });
      broadcastState();
    }
  }

  isProcessingQueue = false;
  broadcastState();
  
  if (extractorState.status === 'COMPLETED' && emailQueue.length === 0) {
    finalizeSession();
  }
}

chrome.runtime.onMessage.addListener((message: any, _sender: any, sendResponse: any) => {
  if (message.type === 'GET_STATE') {
    sendResponse({
      ...extractorState,
      queueLength: emailQueue.length
    });
    return false;
  }

  if (message.type === 'START_EXTRACTION') {
    extractorState.status = 'EXTRACTING';
    extractorState.keyword = message.keyword || 'Search Results';
    extractorState.leads = [];
    extractorState.emailsDiscovered = 0;
    emailQueue.length = 0;
    broadcastState();
    
    chrome.tabs.query({ url: '*://*.google.com/maps/*' }, (tabs: any) => {
      if (tabs.length > 0) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'START_SCRAPING' }).catch(err => {
          console.error('Content script not connected:', err);
          extractorState.status = 'IDLE';
          broadcastState();
        });
      }
    });
    return false;
  }
  
  if (message.type === 'OPEN_DASHBOARD') {
    chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
    return false;
  }

  if (message.type === 'STOP_EXTRACTION') {
    extractorState.status = 'IDLE';
    broadcastState();
    finalizeSession();

    chrome.tabs.query({ url: '*://*.google.com/maps/*' }, (tabs: any) => {
      tabs.forEach((tab: any) => {
        chrome.tabs.sendMessage(tab.id, { type: 'STOP_SCRAPING' }).catch(console.error);
      });
    });
    return false;
  }

  if (message.type === 'LOAD_SESSION') {
    const sessionData = message.session;
    extractorState.status = 'IDLE';
    extractorState.leads = sessionData.data;
    extractorState.keyword = sessionData.keyword;
    extractorState.emailsDiscovered = sessionData.data.reduce((acc: number, l: Lead) => acc + (l.emails?.length || 0), 0);
    emailQueue.length = 0;
    broadcastState();
    return false;
  }

  if (message.type === 'CLEAR_DATA') {
    extractorState.leads = [];
    extractorState.emailsDiscovered = 0;
    extractorState.status = 'IDLE';
    extractorState.keyword = '';
    emailQueue.length = 0;
    broadcastState();
    return false;
  }

  if (message.type === 'LEADS_EXTRACTED') {
    const newLeads = message.leads || [];
    
    const existingHashes = new Set(extractorState.leads.map(getLeadHash));
    const uniqueNew = newLeads.filter((l: Lead) => {
      const hash = getLeadHash(l);
      if (existingHashes.has(hash)) return false;
      existingHashes.add(hash);
      return true;
    });
    
    if (uniqueNew.length > 0) {
      uniqueNew.forEach((l: Lead) => {
        l.emails = [];
        l.whatsappLinks = [];
        l.whatsappNumbers = [];
        l.socialLinks = {};
      });
      extractorState.leads = [...extractorState.leads, ...uniqueNew];
      
      uniqueNew.forEach((l: Lead) => {
        if (l.website && !emailQueue.includes(l.website)) {
          const lowerWeb = l.website.toLowerCase();
          if (!lowerWeb.includes('google.com') && !lowerWeb.includes('google.co') && !lowerWeb.includes('goo.gl')) {
            emailQueue.push(l.website);
          }
        }
      });
      
      broadcastState();
      processEmailQueue();
    }
    return false;
  }

  if (message.type === 'DELETE_LEADS') {
    const urlsToDelete = new Set(message.mapUrls || []);
    extractorState.leads = extractorState.leads.filter(l => !urlsToDelete.has(l.mapUrl));
    extractorState.emailsDiscovered = extractorState.leads.reduce((acc: number, l: Lead) => acc + (l.emails?.length || 0), 0);
    broadcastState();
    return false;
  }

  if (message.type === 'EXTRACTION_COMPLETED') {
    extractorState.status = 'COMPLETED';
    broadcastState();
    if (emailQueue.length === 0) {
      finalizeSession();
    }
    return false;
  }
});
