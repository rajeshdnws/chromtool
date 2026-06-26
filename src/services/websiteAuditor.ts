import type { WebsiteAudit, OpportunityLevel } from '../types';

export function auditWebsite(
  html: string,
  url: string,
  loadTimeMs: number,
  hasWhatsapp: boolean,
  _hasEmails: boolean,
  socialCount: number
): WebsiteAudit {
  const websiteIssues: string[] = [];
  const aiRecommendations: string[] = [];
  const lowerHtml = html.toLowerCase();

  // 1. SSL Check
  const hasSsl = url.startsWith('https://');
  if (!hasSsl) {
    websiteIssues.push('Website is not secure (Missing HTTPS/SSL)');
    aiRecommendations.push('Install a valid SSL certificate to protect visitor data and boost Google rankings.');
  }

  // 2. Chatbot Detection Engine
  let chatbotDetected = false;
  let chatbotType = 'None';

  if (lowerHtml.includes('tawk.to')) { chatbotDetected = true; chatbotType = 'Tawk.to'; }
  else if (lowerHtml.includes('crisp.chat') || lowerHtml.includes('$crisp')) { chatbotDetected = true; chatbotType = 'Crisp'; }
  else if (lowerHtml.includes('intercom.io') || lowerHtml.includes('intercom(')) { chatbotDetected = true; chatbotType = 'Intercom'; }
  else if (lowerHtml.includes('zendesk') || lowerHtml.includes('zopim')) { chatbotDetected = true; chatbotType = 'Zendesk Chat'; }
  else if (lowerHtml.includes('driftt.com')) { chatbotDetected = true; chatbotType = 'Drift'; }
  else if (lowerHtml.includes('livechatinc.com')) { chatbotDetected = true; chatbotType = 'LiveChat'; }
  else if (lowerHtml.includes('hs-scripts.com') || lowerHtml.includes('hubspot')) { chatbotDetected = true; chatbotType = 'HubSpot Chat'; }
  else if (lowerHtml.includes('freshchat.com')) { chatbotDetected = true; chatbotType = 'Freshchat'; }
  else if (lowerHtml.includes('customerchat')) { chatbotDetected = true; chatbotType = 'Facebook Messenger'; }
  else if (lowerHtml.includes('botpress') || lowerHtml.includes('tidio') || lowerHtml.includes('chatbase') || lowerHtml.includes('ai-chat')) {
    chatbotDetected = true;
    chatbotType = 'AI Chatbot';
  } else if (hasWhatsapp || lowerHtml.includes('wa.me') || lowerHtml.includes('whatsapp-widget')) {
    chatbotDetected = true;
    chatbotType = 'WhatsApp Chat Widget';
  }

  let chatbotScore = 0;
  let chatbotRecommendation = '';

  if (!chatbotDetected) {
    websiteIssues.push('Website is missing a customer support chatbot');
    chatbotRecommendation = 'Implement an AI-powered chatbot to answer customer questions, capture leads, schedule appointments, provide instant support, and improve conversion rates.';
    aiRecommendations.push(chatbotRecommendation);
  } else if (chatbotType === 'AI Chatbot') {
    chatbotScore = 100;
  } else {
    chatbotScore = 50; // Basic Live Chat
    chatbotRecommendation = 'Upgrade basic manual live chat widget to an autonomous 24/7 AI Chatbot agent.';
  }

  // 3. SEO Score Calculation (0-100)
  let seoScore = 100;
  const hasTitle = /<title[^>]*>[^<]{5,}<\/title>/i.test(html);
  const hasMetaDesc = lowerHtml.includes('name="description"') || lowerHtml.includes("name='description'");
  const hasH1 = /<h1[^>]*>.*?<\/h1>/is.test(html);
  const hasOg = lowerHtml.includes('property="og:') || lowerHtml.includes("property='og:");

  if (!hasTitle) seoScore -= 30;
  if (!hasMetaDesc) seoScore -= 30;
  if (!hasH1) seoScore -= 20;
  if (!hasOg) seoScore -= 20;
  seoScore = Math.max(0, seoScore);

  if (seoScore < 100) {
    const missing = [!hasTitle && 'Title tag', !hasMetaDesc && 'Meta description', !hasH1 && 'H1 heading', !hasOg && 'Open Graph preview'].filter(Boolean).join(', ');
    websiteIssues.push(`Poor on-page SEO setup (Missing: ${missing})`);
  }

  // 4. Mobile Score Calculation (0-100)
  let mobileScore = 100;
  const isMobileFriendly = lowerHtml.includes('name="viewport"') || lowerHtml.includes("name='viewport'");
  if (!isMobileFriendly) {
    mobileScore -= 60;
    websiteIssues.push('Website is not mobile friendly (Missing Viewport meta tag)');
  }
  if (lowerHtml.includes('<table') && lowerHtml.includes('width="1000')) {
    mobileScore -= 40;
    websiteIssues.push('Fixed-width table layout detected');
  }
  mobileScore = Math.max(0, mobileScore);

  // 5. Speed Score Calculation (0-100)
  let speedScore = 100;
  if (loadTimeMs > 5000) {
    speedScore = 30;
    websiteIssues.push(`Website is slow (${(loadTimeMs / 1000).toFixed(1)}s load delay)`);
  } else if (loadTimeMs > 2500) {
    speedScore = 70;
  }

  // 6. Conversion Score Calculation (0-100)
  let conversionScore = 100;
  const hasForm = lowerHtml.includes('<form');
  const hasCallOrTel = lowerHtml.includes('tel:') || lowerHtml.includes('call ');
  if (!hasForm) conversionScore -= 25;
  if (!hasCallOrTel) conversionScore -= 25;
  if (!hasWhatsapp) conversionScore -= 25;
  if (!chatbotDetected) conversionScore -= 25;
  conversionScore = Math.max(0, conversionScore);

  // 7. Design & Tech Score Calculation (0-100)
  let designScore = 100;
  let detectedTechnology = 'Custom / HTML5';
  if (lowerHtml.includes('wp-content')) detectedTechnology = 'WordPress';
  else if (lowerHtml.includes('cdn.shopify.com')) detectedTechnology = 'Shopify';
  else if (lowerHtml.includes('wix.com') || lowerHtml.includes('wixsite.com')) detectedTechnology = 'Wix';
  else if (lowerHtml.includes('squarespace.com')) detectedTechnology = 'Squarespace';
  else if (lowerHtml.includes('__next')) detectedTechnology = 'Next.js / React';

  if (url.includes('.wixsite.com') || lowerHtml.includes('wp-content/themes') && lowerHtml.includes('ver=3.')) {
    designScore -= 40;
    websiteIssues.push(`Obsolete CMS / Free Subdomain Tier (${detectedTechnology})`);
  }
  if (socialCount === 0) designScore -= 20;
  if (!hasSsl) designScore -= 20;
  designScore = Math.max(0, designScore);

  // Overall Quality & Opportunity Score Math
  const websiteScore = Math.round((seoScore + mobileScore + speedScore + conversionScore + designScore + chatbotScore) / 6);
  let opportunityScore = 100 - websiteScore;
  if (!chatbotDetected) opportunityScore += 15; // +15 Penalty impact as requested
  opportunityScore = Math.min(100, Math.max(0, opportunityScore));

  let opportunityLevel: OpportunityLevel = 'Modern Website';
  if (opportunityScore >= 81) opportunityLevel = 'High Priority Prospect';
  else if (opportunityScore >= 51) opportunityLevel = 'Strong Web Development Opportunity';
  else if (opportunityScore >= 21) opportunityLevel = 'Minor Improvements Needed';

  const screenshotUrl = `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=400`;

  if (websiteIssues.length === 0) {
    websiteIssues.push('Website is fully optimized.');
  }

  return {
    websiteScore,
    opportunityScore,
    opportunityLevel,
    seoScore,
    designScore,
    mobileScore,
    conversionScore,
    speedScore,
    detectedTechnology,
    websiteIssues,
    aiRecommendations,
    auditDate: Date.now(),
    screenshotUrl,
    loadTimeMs,
    hasSsl,
    isMobileFriendly,
    chatbotDetected,
    chatbotType,
    chatbotScore,
    chatbotRecommendation
  };
}
