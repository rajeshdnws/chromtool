export interface Lead {
  name: string;
  category: string;
  rating: string;
  reviews: string;
  phone: string;
  address: string;
  website: string;
  mapUrl: string;
  emails?: string[];
  whatsappLinks?: string[];
  whatsappNumbers?: string[];
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    twitter?: string;
  };
  error?: string;
  audit?: WebsiteAudit;
  websiteScore?: number;
  seoScore?: number;
  designScore?: number;
  mobileScore?: number;
  conversionScore?: number;
  speedScore?: number;
  detectedTechnology?: string;
  websiteIssues?: string[];
  aiRecommendations?: string[];
  auditDate?: number;
  opportunityLevel?: OpportunityLevel;
  chatbotDetected?: boolean;
  chatbotType?: string;
  chatbotScore?: number;
  chatbotRecommendation?: string;
}

export type OpportunityLevel = 'Modern Website' | 'Minor Improvements Needed' | 'Strong Web Development Opportunity' | 'High Priority Prospect';

export interface WebsiteAudit {
  websiteScore: number;
  opportunityScore: number;
  opportunityLevel: OpportunityLevel;
  seoScore: number;
  designScore: number;
  mobileScore: number;
  conversionScore: number;
  speedScore: number;
  detectedTechnology: string;
  websiteIssues: string[];
  aiRecommendations: string[];
  auditDate: number;
  screenshotUrl: string;
  loadTimeMs: number;
  hasSsl: boolean;
  isMobileFriendly: boolean;
  chatbotDetected: boolean;
  chatbotType: string;
  chatbotScore: number;
  chatbotRecommendation: string;
}

export interface Settings {
  crawlDelay: number;
  maxBusinesses: number;
  exportFormat: 'csv' | 'json';
  emailDepth: 'homepage' | 'deep';
  autoStopLimit: number;
}

export interface Session {
  id: string;
  keyword: string;
  date: number;
  leadsCount: number;
  data: Lead[];
}

export interface ScrapeResult {
  emails: string[];
  whatsappLinks: string[];
  whatsappNumbers: string[];
  socialLinks: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    twitter?: string;
  };
  error?: string;
  audit?: WebsiteAudit;
}

export type ExtractorStatus = 'IDLE' | 'EXTRACTING' | 'COMPLETED';

export interface ExtractorState {
  status: ExtractorStatus;
  leads: Lead[];
  emailsDiscovered: number;
  keyword: string;
}
