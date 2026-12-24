import type { ChatMessage, SiteAdapter } from './types';

function isStreaming(article: Element): boolean {
  if (article.getAttribute('data-perf-row-streaming') === 'true') return true;
  const assistant = article.querySelector('[data-testid="assistant-message"]');
  return assistant?.getAttribute('data-is-streaming') === 'true';
}

function readText(article: Element, role: 'user' | 'assistant'): string {
  if (role === 'user') {
    return article.querySelector('[data-testid="user-message"]')?.textContent?.trim() ?? '';
  }
  const assistant = article.querySelector('[data-testid="assistant-message"]');
  if (!assistant) return '';
  return [...assistant.querySelectorAll('[data-cds="Prose"]')]
    .map((prose) => prose.textContent?.trim() ?? '')
    .filter((text) => text !== '')
    .join('\n\n');
}

export const claudeAdapter: SiteAdapter = {
  id: 'claude',
  matches(url) {
    return url.hostname === 'claude.ai';
  },
  readMessages(doc) {
    const messages: ChatMessage[] = [];
    for (const article of doc.querySelectorAll('article[data-transcript-row="true"]')) {
      if (isStreaming(article)) continue;

      const row = article.getAttribute('data-perf-row');
      const role = row === 'human' ? 'user' : row === 'assistant' ? 'assistant' : null;
      if (!role) continue;

      const id = article.getAttribute('data-of')?.trim();
      if (!id) continue;

      const text = readText(article, role);
      if (text === '') continue;

      messages.push({ id, role, text });
    }
    return messages;
  },
  readUsage() {
    return null;
  },
};
