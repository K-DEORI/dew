import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../src/adapters/types';
import { MessageTracker } from '../src/core/tracker';
import { countTextTokens } from '../src/core/tokens';

const user = (id: string, text: string): ChatMessage => ({ id, role: 'user', text });
const assistant = (id: string, text: string): ChatMessage => ({ id, role: 'assistant', text });

describe('MessageTracker', () => {
  it('does not count messages that existed before priming', () => {
    let messages: ChatMessage[] = [
      user('old-u', 'Old question'),
      assistant('old-a', 'Old answer'),
    ];
    const tracker = new MessageTracker(() => messages);
    tracker.prime();

    expect(tracker.scan()).toBeNull();
    expect(tracker.totals()).toEqual({ inputTokens: 0, outputTokens: 0, messages: 0 });
  });

  it('counts input and output tokens separately for new messages', () => {
    let messages: ChatMessage[] = [user('old-u', 'Old question')];
    const tracker = new MessageTracker(() => messages);
    tracker.prime();

    messages = [...messages, user('new-u', 'New question'), assistant('new-a', 'New answer')];
    const totals = tracker.scan();

    expect(totals).toEqual({
      inputTokens: countTextTokens('New question'),
      outputTokens: countTextTokens('New answer'),
      messages: 2,
    });
  });

  it('deduplicates by message id across scans', () => {
    let messages: ChatMessage[] = [];
    const tracker = new MessageTracker(() => messages);
    tracker.prime();

    messages = [user('u1', 'Hello')];
    expect(tracker.scan()?.messages).toBe(1);
    expect(tracker.scan()).toBeNull();
    expect(tracker.totals().messages).toBe(1);

    messages = [user('u1', 'Hello'), assistant('a1', 'Hi')];
    expect(tracker.scan()?.messages).toBe(2);
    expect(tracker.scan()).toBeNull();
    expect(tracker.totals().messages).toBe(2);
  });

  it('counts a streamed reply only once it appears complete', () => {
    let messages: ChatMessage[] = [];
    const tracker = new MessageTracker(() => messages);
    tracker.prime();

    messages = [user('u1', 'Tell me a story')];
    tracker.scan();

    // While streaming, the adapter only returns finished messages.
    messages = [user('u1', 'Tell me a story')];
    expect(tracker.scan()).toBeNull();

    messages = [user('u1', 'Tell me a story'), assistant('a1', 'Once upon a time.')];
    expect(tracker.scan()).toEqual({
      inputTokens: countTextTokens('Tell me a story'),
      outputTokens: countTextTokens('Once upon a time.'),
      messages: 2,
    });
  });

  it('does not recount old messages when a chat is reopened', () => {
    let messages: ChatMessage[] = [];
    const tracker = new MessageTracker(() => messages);
    tracker.prime();

    messages = [user('u1', 'Question')];
    tracker.scan();
    expect(tracker.totals().messages).toBe(1);

    // Reopening a chat shows history; rebaseline marks all of it as old.
    messages = [user('u0', 'Earlier'), assistant('a0', 'Earlier answer'), user('u1', 'Question')];
    tracker.rebaseline();
    expect(tracker.scan()).toBeNull();
    expect(tracker.totals().messages).toBe(1);
  });
});
