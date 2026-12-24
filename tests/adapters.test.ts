import { describe, expect, it } from 'vitest';
import { ADAPTERS, SITE_NAMES, detectAdapter } from '../src/adapters/detect';

describe('site detection', () => {
  it.each([
    ['https://claude.ai/chat/abc', 'claude', 'Claude'],
    ['https://chatgpt.com/c/123', 'chatgpt', 'ChatGPT'],
    ['https://gemini.google.com/app/xyz', 'gemini', 'Gemini'],
  ])('detects %s as %s', (href, id, name) => {
    const adapter = detectAdapter(new URL(href));
    expect(adapter?.id).toBe(id);
    expect(SITE_NAMES[id as keyof typeof SITE_NAMES]).toBe(name);
  });

  it('covers every adapter id and name', () => {
    expect(ADAPTERS.map((adapter) => adapter.id).sort()).toEqual([
      'chatgpt',
      'claude',
      'gemini',
    ]);
    expect(ADAPTERS.map((adapter) => SITE_NAMES[adapter.id]).sort()).toEqual([
      'ChatGPT',
      'Claude',
      'Gemini',
    ]);
  });

  it('returns undefined for an unknown hostname', () => {
    expect(detectAdapter(new URL('https://example.com/'))).toBeUndefined();
  });

  it('rejects lookalike hostnames', () => {
    expect(detectAdapter(new URL('https://notclaude.ai/'))).toBeUndefined();
    expect(detectAdapter(new URL('https://www.claude.ai/'))).toBeUndefined();
    expect(detectAdapter(new URL('https://chatgpt.com.example.com/'))).toBeUndefined();
    expect(detectAdapter(new URL('https://gemini.google.com.example.com/'))).toBeUndefined();
  });
});
