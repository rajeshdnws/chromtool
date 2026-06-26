import type { Settings, Session } from '../types';

export const defaultSettings: Settings = {
  crawlDelay: 2000,
  maxBusinesses: 1000,
  exportFormat: 'csv',
  emailDepth: 'deep',
  autoStopLimit: 50
};

export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get('settings');
  return { ...defaultSettings, ...(result.settings || {}) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ settings });
}

export async function getSessions(): Promise<Session[]> {
  const result = await chrome.storage.local.get('sessions');
  return (result as any).sessions || [];
}

export async function saveSession(session: Session): Promise<void> {
  const sessions = await getSessions();
  sessions.push(session);
  await chrome.storage.local.set({ sessions });
}

export async function clearSessions(): Promise<void> {
  await chrome.storage.local.set({ sessions: [] });
}
