import type { SiteAdapter } from './types';

export const chatgptAdapter: SiteAdapter = {
  id: 'chatgpt',
  matches(url) {
    return url.hostname === 'chatgpt.com';
  },
  readMessages() {
    return [];
  },
  readUsage() {
    return null;
  },
};
