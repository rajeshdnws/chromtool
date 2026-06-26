import type { ScrapeResult } from '../types';
import { sanitizeText, validateUrl, isValidEmail } from '../utils/sanitize';
import { TimeoutError, BlockedError, MissingWebsiteError } from '../utils/errors';
import { auditWebsite } from './websiteAuditor';

const HREF_REGEX = /href=["']([^"']+)["']/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_REGEX) || [];
  return [...new Set(matches.filter(isValidEmail).map(e => sanitizeText(e).toLowerCase()))];
}

function classifyLinks(html: string, baseUrl: string) {
  const links = new Set<string>();
  const allHrefs = new Set<string>();
  
  let match;
  while ((match = HREF_REGEX.exec(html)) !== null) {
    const rawHref = match[1];
    if (rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) continue;
    
    const safeHref = validateUrl(new URL(rawHref, baseUrl).href);
    if (!safeHref) continue;

    allHrefs.add(safeHref);

    try {
      const url = new URL(safeHref);
      if (url.hostname === new URL(baseUrl).hostname) {
        url.hash = '';
        links.add(url.href);
      }
    } catch {
      // Invalid
    }
  }

  const socialLinks: Record<string, string> = {};
  const whatsappLinks = new Set<string>();
  const whatsappNumbers = new Set<string>();

  for (const href of allHrefs) {
    const lower = href.toLowerCase();
    
    if (lower.includes('wa.me') || lower.includes('whatsapp.com') || lower.includes('api.whatsapp.com')) {
      whatsappLinks.add(href);
      const phoneMatch = href.match(/(?:wa\.me\/|phone=)([0-9]+)/i);
      if (phoneMatch && phoneMatch[1]) {
        whatsappNumbers.add(sanitizeText(phoneMatch[1]));
      }
    } else if (lower.includes('facebook.com') && !socialLinks.facebook) {
      socialLinks.facebook = href;
    } else if (lower.includes('instagram.com') && !socialLinks.instagram) {
      socialLinks.instagram = href;
    } else if (lower.includes('linkedin.com') && !socialLinks.linkedin) {
      socialLinks.linkedin = href;
    } else if (lower.includes('youtube.com') && !socialLinks.youtube) {
      socialLinks.youtube = href;
    } else if ((lower.includes('twitter.com') || lower.includes('x.com')) && !socialLinks.twitter) {
      socialLinks.twitter = href;
    }
  }

  return { internalLinks: [...links], socialLinks, whatsappLinks: [...whatsappLinks], whatsappNumbers: [...whatsappNumbers] };
}

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') throw new TimeoutError();
    throw err;
  }
  clearTimeout(timeoutId);

  if (!response.ok) {
    if (response.status === 403 || response.status === 401) throw new BlockedError(response.status);
    throw new Error(`HTTP ${response.status}`);
  }
  
  return await response.text();
}

export async function scrapeWebsite(websiteUrl: string): Promise<ScrapeResult> {
  let result: ScrapeResult = { emails: [], whatsappLinks: [], whatsappNumbers: [], socialLinks: {} };
  
  if (!websiteUrl) {
    result.error = new MissingWebsiteError().message;
    return result;
  }

  const validUrl = validateUrl(websiteUrl);
  if (!validUrl) {
    result.error = 'Invalid URL format';
    return result;
  }

  const emails = new Set<string>();
  const visited = new Set<string>();
  const toVisit: string[] = [validUrl];
  let baseUrl;

  try {
    baseUrl = new URL(validUrl).origin;
  } catch {
    result.error = 'Invalid URL format';
    return result;
  }

  const resultSetting = await chrome.storage.local.get('settings');
  const settings: any = resultSetting.settings || { emailDepth: 'deep' };
  
  const priorityKeywords = ['contact', 'about', 'support', 'help'];
  let pagesCrawled = 0;
  const MAX_PAGES = settings.emailDepth === 'homepage' ? 1 : 3;

  const allWhatsapp = new Set<string>();
  const allWhatsappNumbers = new Set<string>();
  let homepageHtml = '';
  let homepageLoadTimeMs = 0;

  try {
    while (toVisit.length > 0 && pagesCrawled < MAX_PAGES) {
      toVisit.sort((a, b) => {
        const aPrior = priorityKeywords.some(k => a.toLowerCase().includes(k)) ? -1 : 1;
        const bPrior = priorityKeywords.some(k => b.toLowerCase().includes(k)) ? -1 : 1;
        return aPrior - bPrior;
      });

      const url = toVisit.shift()!;
      if (visited.has(url)) continue;
      visited.add(url);
      pagesCrawled++;

      let html;
      let fetchTimeMs = 0;
      try {
        const start = Date.now();
        html = await fetchHtml(url);
        fetchTimeMs = Date.now() - start;
      } catch (err: any) {
        if (pagesCrawled === 1) {
          result.error = err.message || 'Fetch failed';
          return result;
        }
        continue;
      }

      if (pagesCrawled === 1) {
        homepageHtml = html;
        homepageLoadTimeMs = fetchTimeMs;
      }

      const pageEmails = extractEmails(html);
      pageEmails.forEach(e => emails.add(e));

      const { internalLinks, socialLinks, whatsappLinks, whatsappNumbers } = classifyLinks(html, baseUrl);
      whatsappLinks.forEach(w => allWhatsapp.add(w));
      whatsappNumbers.forEach(w => allWhatsappNumbers.add(w));

      if (!result.socialLinks.facebook && socialLinks.facebook) result.socialLinks.facebook = socialLinks.facebook;
      if (!result.socialLinks.instagram && socialLinks.instagram) result.socialLinks.instagram = socialLinks.instagram;
      if (!result.socialLinks.linkedin && socialLinks.linkedin) result.socialLinks.linkedin = socialLinks.linkedin;
      if (!result.socialLinks.youtube && socialLinks.youtube) result.socialLinks.youtube = socialLinks.youtube;
      if (!result.socialLinks.twitter && socialLinks.twitter) result.socialLinks.twitter = socialLinks.twitter;

      if (pagesCrawled === 1) {
        for (const link of internalLinks) {
          if (!visited.has(link) && !toVisit.includes(link)) {
            toVisit.push(link);
          }
        }
      }
    }
  } catch (err: any) {
    if (!result.error) result.error = err.message;
  }

  const priorityPrefixes = ['info@', 'contact@', 'sales@', 'support@', 'admin@', 'hello@'];
  result.emails = [...emails].sort((a, b) => {
    const aPrio = priorityPrefixes.some(p => a.startsWith(p)) ? -1 : 1;
    const bPrio = priorityPrefixes.some(p => b.startsWith(p)) ? -1 : 1;
    return aPrio - bPrio;
  });
  result.whatsappLinks = [...allWhatsapp];
  result.whatsappNumbers = [...allWhatsappNumbers];

  if (homepageHtml) {
    const socialCount = Object.keys(result.socialLinks).filter(k => (result.socialLinks as any)[k]).length;
    result.audit = auditWebsite(
      homepageHtml,
      validUrl,
      homepageLoadTimeMs,
      result.whatsappLinks.length > 0 || result.whatsappNumbers.length > 0,
      result.emails.length > 0,
      socialCount
    );
  }

  return result;
}
