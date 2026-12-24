import { chatgptAdapter } from './chatgpt';
import { claudeAdapter } from './claude';
import { geminiAdapter } from './gemini';
import type { SiteAdapter, SiteId } from './types';

export const SITE_NAMES: Record<SiteId, string> = {
  claude: 'Claude',
  chatgpt: 'ChatGPT',
  gemini: 'Gemini',
};

export const ADAPTERS: readonly SiteAdapter[] = [claudeAdapter, chatgptAdapter, geminiAdapter];

export function detectAdapter(url: URL): SiteAdapter | undefined {
  return ADAPTERS.find((adapter) => adapter.matches(url));
}
