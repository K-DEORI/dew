import type { SiteAdapter } from './types';

export const geminiAdapter: SiteAdapter = {
  id: 'gemini',
  matches(url) {
    return url.hostname === 'gemini.google.com';
  },
  readMessages() {
    return [];
  },
  readUsage() {
    return null;
  },
};
