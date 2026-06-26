import { sanitizeText } from './utils/sanitize';

let isScraping = false;

// Helper to delay execution
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function extractLeadData(element: HTMLElement) {
  let name = element.getAttribute('aria-label') || '';
  const mapUrl = (element as HTMLAnchorElement).href || '';
  
  let container = element.closest('.UaQhfb') || element.closest('.Nv254') || element.closest('[role="article"]');
  if (!container) {
     container = element.parentElement?.parentElement?.parentElement || element.parentElement;
  }
  
  if (!name && container) {
    const nameElement = container.querySelector('.fontHeadlineSmall, .qBF1Pd, [role="heading"]');
    name = nameElement?.textContent?.trim() || '';
  }
  
  if (!name && mapUrl) {
    try {
      const urlObj = new URL(mapUrl);
      const placeMatch = urlObj.pathname.match(/\/maps\/place\/([^\/]+)/);
      if (placeMatch && placeMatch[1]) {
        name = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
      }
    } catch {}
  }
  
  if (!name) return null;

  let rating = '';
  let reviews = '';
  if (container) {
    const ratingElement = container.querySelector('.MW4etd');
    const reviewsElement = container.querySelector('.UY7F9');
    
    if (ratingElement) rating = ratingElement.textContent?.trim() || '';
    if (reviewsElement) {
      const rawReviews = reviewsElement.textContent?.trim() || '';
      reviews = rawReviews.replace(/[()]/g, '');
    }
  }

  let category = '';
  let phone = '';
  let address = '';

  const rawLines = container ? (container as HTMLElement).innerText?.split('\n').map(s => s.trim()).filter(Boolean) || [] : [];
  const allTextElements = container ? Array.from(container.querySelectorAll('.W4Eejd, .bodyMedium, [class*="fontBody"]')).map(el => el.textContent?.trim() || '').filter(Boolean) : [];
  const combinedStrings = Array.from(new Set([...rawLines, ...allTextElements]));

  combinedStrings.forEach(line => {
    if (line === name || (line.includes('(') && line.match(/^\d\.\d/))) return;

    const parts = line.split('·').map(p => p.trim()).filter(Boolean);
    parts.forEach(part => {
      const digitCount = (part.match(/\d/g) || []).length;
      if (digitCount >= 8 && !phone) {
        phone = part;
      } else if (part.match(/\b(?:open|closes|closed|24 hours|min|km|mi|₹|\$)\b/i)) {
        // Skip status/distance/price tokens
      } else if (!category && digitCount === 0) {
        category = part;
      } else if (!address && part !== category && digitCount < 6) {
        address = part;
      }
    });
  });

  // Global side-panel details fallback if place panel is open
  if (!phone) {
    const sidePhone = document.querySelector('button[data-item-id*="phone"], [data-tooltip*="phone"], [aria-label*="Phone"]');
    if (sidePhone) phone = sidePhone.textContent?.trim() || '';
  }
  if (!address) {
    const sideAddr = document.querySelector('button[data-item-id*="address"], [data-tooltip*="address"], [aria-label*="Address"]');
    if (sideAddr) address = sideAddr.textContent?.trim() || '';
  }

  let website = '';
  if (container) {
    const websiteEl = container.querySelector('a[data-value="Website"]') || container.querySelector('a[aria-label*="Website"]');
    if (websiteEl) {
      website = (websiteEl as HTMLAnchorElement).href;
    } else {
      const anyLink = container.querySelector('a[href^="http"]:not([href*="google.com"])');
      if (anyLink) website = (anyLink as HTMLAnchorElement).href;
    }
  }

  return {
    name: sanitizeText(name),
    category: sanitizeText(category),
    rating: sanitizeText(rating),
    reviews: sanitizeText(reviews),
    phone: sanitizeText(phone),
    address: sanitizeText(address),
    website,
    mapUrl
  };
}

const extractedUrls = new Set<string>();

async function startScraping() {
  if (isScraping) return;
  isScraping = true;
  extractedUrls.clear();
  
  while (isScraping) {
    // Find all listing links (fallback to all map place links if class changed)
    const links = document.querySelectorAll('a.hfpxzc, a[href*="/maps/place/"]');
    const leads = [];

    for (const link of Array.from(links)) {
      try {
        const urlObj = new URL((link as HTMLAnchorElement).href);
        const cleanUrl = urlObj.origin + urlObj.pathname; // Ignore query params
        if (!extractedUrls.has(cleanUrl)) {
          extractedUrls.add(cleanUrl);
          const data = extractLeadData(link as HTMLElement);
          if (data) leads.push(data);
        }
      } catch {
        // invalid URL
      }
    }

    if (leads.length > 0) {
      chrome.runtime.sendMessage({ type: 'LEADS_EXTRACTED', leads }).catch(() => {});
    }

    await sleep(1000); // Check for new listings every second as user scrolls
  }
}

function stopScraping() {
  isScraping = false;
}

function injectUI() {
  if (document.getElementById('lead-extractor-ui')) return;

  const container = document.createElement('div');
  container.id = 'lead-extractor-ui';
  container.style.position = 'fixed';
  container.style.bottom = '30px';
  container.style.right = '30px';
  container.style.zIndex = '999999';
  container.style.fontFamily = 'system-ui, sans-serif';

  const btnContainer = document.createElement('div');
  btnContainer.style.display = 'flex';
  btnContainer.style.gap = '10px';

  const startBtn = document.createElement('button');
  startBtn.innerText = 'Extract to CSV';
  startBtn.style.padding = '12px 24px';
  startBtn.style.backgroundColor = '#2563eb';
  startBtn.style.color = 'white';
  startBtn.style.border = 'none';
  startBtn.style.borderRadius = '8px';
  startBtn.style.fontWeight = 'bold';
  startBtn.style.cursor = 'pointer';
  startBtn.style.boxShadow = '0 4px 6px -1px rgb(0 0 0 / 0.1)';
  startBtn.style.transition = 'all 0.2s';
  
  startBtn.onmouseenter = () => startBtn.style.transform = 'translateY(-2px)';
  startBtn.onmouseleave = () => startBtn.style.transform = 'translateY(0)';
  
  startBtn.onclick = () => {
    if (isScraping) {
      chrome.runtime.sendMessage({ type: 'STOP_EXTRACTION' });
    } else {
      chrome.runtime.sendMessage({ type: 'START_EXTRACTION', keyword: 'Google Maps Search' });
    }
  };

  const dashBtn = document.createElement('button');
  dashBtn.innerText = 'Dashboard';
  dashBtn.style.padding = '12px 24px';
  dashBtn.style.backgroundColor = '#1e293b';
  dashBtn.style.color = 'white';
  dashBtn.style.border = 'none';
  dashBtn.style.borderRadius = '8px';
  dashBtn.style.fontWeight = 'bold';
  dashBtn.style.cursor = 'pointer';
  dashBtn.style.boxShadow = '0 4px 6px -1px rgb(0 0 0 / 0.1)';
  dashBtn.style.transition = 'all 0.2s';
  
  dashBtn.onmouseenter = () => dashBtn.style.transform = 'translateY(-2px)';
  dashBtn.onmouseleave = () => dashBtn.style.transform = 'translateY(0)';
  
  dashBtn.onclick = () => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  };

  btnContainer.appendChild(startBtn);
  btnContainer.appendChild(dashBtn);
  container.appendChild(btnContainer);
  document.body.appendChild(container);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectUI);
} else {
  injectUI();
}

// Sync state on load in case the user navigated to a new search while recording
chrome.runtime.sendMessage({ type: 'GET_STATE' }, (state) => {
  if (state && state.status === 'EXTRACTING') {
    isScraping = true;
    startScraping();
    const btn = document.querySelector('#lead-extractor-ui button') as HTMLButtonElement;
    if (btn) {
      const count = state.leads?.length || 0;
      btn.innerText = count > 0 ? `Stop & Save CSV (${count})` : 'Stop & Save CSV';
      btn.style.backgroundColor = '#ef4444';
    }
  }
});

chrome.runtime.onMessage.addListener((message: any, _sender: any, sendResponse: any) => {
  if (message.type === 'START_SCRAPING') {
    startScraping();
    const btn = document.querySelector('#lead-extractor-ui button') as HTMLButtonElement;
    if (btn) {
      btn.innerText = 'Stop & Save CSV';
      btn.style.backgroundColor = '#ef4444';
    }
    sendResponse({ status: 'started' });
  } else if (message.type === 'STOP_SCRAPING') {
    stopScraping();
    const btn = document.querySelector('#lead-extractor-ui button') as HTMLButtonElement;
    if (btn) {
      btn.innerText = 'Extract to CSV';
      btn.style.backgroundColor = '#2563eb';
    }
    sendResponse({ status: 'stopped' });
  } else if (message.type === 'STATE_UPDATED' && isScraping) {
    const btn = document.querySelector('#lead-extractor-ui button') as HTMLButtonElement;
    if (btn) {
      const count = message.leads?.length || 0;
      btn.innerText = count > 0 ? `Stop & Save CSV (${count})` : 'Stop & Save CSV';
    }
  }
  return false;
});

// Hover Extraction Feature: Collect data when hovering over a business card
let lastHoveredUrl = '';

document.addEventListener('mouseover', (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  const link = (target.closest('a.hfpxzc') || target.closest('a[href*="/maps/place/"]')) as HTMLAnchorElement;
  if (link) {
    const url = link.href;
    if (url && url !== lastHoveredUrl) {
      lastHoveredUrl = url;
      const data = extractLeadData(link);
      if (data) {
        chrome.runtime.sendMessage({ type: 'LEADS_EXTRACTED', leads: [data] }).catch(() => {});
      }
    }
  }
});
