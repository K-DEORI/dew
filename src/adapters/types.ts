export type SiteId = 'claude' | 'chatgpt' | 'gemini';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface UsageReading {
  percentUsed: number;
  resetsAt?: string;
}

export interface SiteAdapter {
  id: SiteId;
  matches(url: URL): boolean;
  readMessages(doc: Document): ChatMessage[];
  readUsage(doc: Document): UsageReading | null;
}
