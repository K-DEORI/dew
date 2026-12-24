// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { claudeAdapter } from '../src/adapters/claude';
import { countTextTokens } from '../src/core/tokens';
import { observeMessages } from '../src/core/tracker';
import type { UsageTotals } from '../src/core/tracker';

const fixture = (name: string): string =>
  readFileSync(resolve(process.cwd(), 'tests', 'fixtures', name), 'utf8');

const loadFixture = (name: string): Document => {
  document.body.innerHTML = fixture(name);
  return document;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('claudeAdapter.readMessages', () => {
  it('reads completed user and assistant messages', () => {
    const messages = claudeAdapter.readMessages(loadFixture('claude-chat.html'));
    expect(messages).toEqual([
      {
        id: '01a2a6fb-7364-78c4-8dfa-db8ed7797838',
        role: 'user',
        text: 'Example text',
      },
      {
        id: '01a2a6fb-7364-78c4-8dfa-cb8ed7797838',
        role: 'assistant',
        text: 'Example text',
      },
    ]);
  });

  it('omits a streaming assistant reply', () => {
    expect(claudeAdapter.readMessages(loadFixture('claude-streaming.html'))).toEqual([]);
  });

  it('reads the reply once the streaming flags clear', () => {
    const doc = loadFixture('claude-streaming.html');
    const article = doc.querySelector('article')!;
    article.setAttribute('data-perf-row-streaming', 'false');
    doc.querySelector('[data-testid="assistant-message"]')!.setAttribute('data-is-streaming', 'false');

    const messages = claudeAdapter.readMessages(doc);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      id: '01a2a704-ee50-7d63-be32-7ce31936b760',
      role: 'assistant',
      text: 'Example text',
    });
  });
});

describe('Claude message tracking with fixtures', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('starts at zero when the page reloads with an existing chat', async () => {
    loadFixture('claude-chat.html');
    const observer = observeMessages(claudeAdapter, { debounceMs: 10, baselineQuietMs: 10 });
    try {
      await wait(30);
      expect(observer.tracker.totals()).toEqual({
        inputTokens: 0,
        outputTokens: 0,
        messages: 0,
      });
    } finally {
      observer.stop();
    }
  });

  it('does not count history that renders after the script starts', async () => {
    document.body.innerHTML = '';
    const observer = observeMessages(claudeAdapter, { debounceMs: 10, baselineQuietMs: 25 });
    try {
      await wait(5);
      document.body.innerHTML = fixture('claude-chat.html');
      await wait(80);
      expect(observer.tracker.totals()).toEqual({
        inputTokens: 0,
        outputTokens: 0,
        messages: 0,
      });
    } finally {
      observer.stop();
    }
  });

  it('counts new messages and waits for a streamed reply to finish', async () => {
    loadFixture('claude-chat.html');
    const events: UsageTotals[] = [];
    const observer = observeMessages(claudeAdapter, {
      debounceMs: 10,
      baselineQuietMs: 10,
      onTotals: (totals) => events.push({ ...totals }),
    });

    try {
      await wait(30);
      const conversation = document.body.firstElementChild!;

      const userRow = document
        .querySelector('[data-perf-row="human"]')!
        .closest('.shell-turn')!
        .cloneNode(true) as HTMLElement;
      userRow.querySelector('article')!.setAttribute('data-of', 'new-user-message');
      conversation.append(userRow);

      await wait(50);

      expect(observer.tracker.totals()).toEqual({
        inputTokens: countTextTokens('Example text'),
        outputTokens: 0,
        messages: 1,
      });
      expect(events).toHaveLength(1);

      const container = document.createElement('div');
      container.innerHTML = fixture('claude-streaming.html');
      const streaming = container.firstElementChild as HTMLElement;
      conversation.append(streaming);

      await wait(50);
      expect(observer.tracker.totals().messages).toBe(1);

      streaming.setAttribute('data-perf-row-streaming', 'false');
      streaming
        .querySelector('[data-testid="assistant-message"]')!
        .setAttribute('data-is-streaming', 'false');
      streaming.querySelector('[data-cds="Prose"] p')!.textContent = 'Final answer';

      await wait(50);

      expect(observer.tracker.totals()).toEqual({
        inputTokens: countTextTokens('Example text'),
        outputTokens: countTextTokens('Final answer'),
        messages: 2,
      });
      expect(events.at(-1)?.messages).toBe(2);
    } finally {
      observer.stop();
    }
  });

  it('does not recount an old chat when the route changes', async () => {
    loadFixture('claude-chat.html');
    const observer = observeMessages(claudeAdapter, { debounceMs: 10, baselineQuietMs: 10 });

    try {
      await wait(30);
      const conversation = document.body.firstElementChild!;
      const userRow = document
        .querySelector('[data-perf-row="human"]')!
        .closest('.shell-turn')!
        .cloneNode(true) as HTMLElement;
      userRow.querySelector('article')!.setAttribute('data-of', 'new-user-message');
      conversation.append(userRow);
      await wait(50);
      const before = observer.tracker.totals();
      expect(before.messages).toBe(1);

      loadFixture('claude-chat.html');
      observer.rebaseline();
      await wait(50);

      expect(observer.tracker.totals()).toEqual(before);
    } finally {
      observer.stop();
    }
  });
});
