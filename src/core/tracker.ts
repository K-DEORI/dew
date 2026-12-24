import type { ChatMessage, SiteAdapter } from '../adapters/types';
import { countTextTokens } from './tokens';

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  messages: number;
}

export class MessageTracker {
  private readonly seen = new Set<string>();
  private inputTokens = 0;
  private outputTokens = 0;
  private messageCount = 0;

  constructor(private readonly read: () => readonly ChatMessage[]) {}

  prime(): void {
    for (const message of this.read()) this.seen.add(message.id);
  }

  rebaseline(): void {
    this.prime();
  }

  scan(): UsageTotals | null {
    let changed = false;
    for (const message of this.read()) {
      if (this.seen.has(message.id)) continue;
      this.seen.add(message.id);
      const tokens = countTextTokens(message.text);
      if (message.role === 'user') {
        this.inputTokens += tokens;
      } else {
        this.outputTokens += tokens;
      }
      this.messageCount += 1;
      changed = true;
    }
    return changed ? this.totals() : null;
  }

  totals(): UsageTotals {
    return {
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      messages: this.messageCount,
    };
  }
}

export interface ObserveMessagesOptions {
  doc?: Document;
  debounceMs?: number;
  onTotals?: (totals: UsageTotals) => void;
  baselineQuietMs?: number;
}

export interface MessageObserver {
  tracker: MessageTracker;
  rebaseline(): void;
  stop(): void;
}

export function observeMessages(
  adapter: SiteAdapter,
  options: ObserveMessagesOptions = {},
): MessageObserver {
  const doc = options.doc ?? document;
  const debounceMs = options.debounceMs ?? 400;
  const baselineQuietMs = options.baselineQuietMs ?? 2000;
  const tracker = new MessageTracker(() => adapter.readMessages(doc));

  let ready = false;
  let scanTimer: ReturnType<typeof setTimeout> | undefined;
  let warmupTimer: ReturnType<typeof setTimeout> | undefined;
  let warmupSignature = '';

  const signature = () =>
    adapter
      .readMessages(doc)
      .map((message) => message.id)
      .join('\n');

  const finishWarmup = () => {
    warmupTimer = undefined;
    tracker.prime();
    ready = true;
  };

  const scheduleWarmup = () => {
    clearTimeout(warmupTimer);
    warmupTimer = setTimeout(finishWarmup, baselineQuietMs);
  };

  const startWarmup = () => {
    ready = false;
    clearTimeout(scanTimer);
    warmupSignature = signature();
    scheduleWarmup();
  };

  const scan = () => {
    scanTimer = undefined;
    const totals = tracker.scan();
    if (totals) options.onTotals?.(totals);
  };

  const observer = new MutationObserver(() => {
    if (!ready) {
      const current = signature();
      if (current !== warmupSignature) {
        warmupSignature = current;
        scheduleWarmup();
      }
      return;
    }
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, debounceMs);
  });

  startWarmup();

  const target = doc.body ?? doc.documentElement;
  if (target) {
    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  return {
    tracker,
    rebaseline() {
      startWarmup();
    },
    stop() {
      clearTimeout(scanTimer);
      clearTimeout(warmupTimer);
      observer.disconnect();
    },
  };
}
