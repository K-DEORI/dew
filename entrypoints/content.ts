import { detectAdapter } from '../src/adapters/detect';
import type { SiteId } from '../src/adapters/types';
import { observeMessages } from '../src/core/tracker';
import { mountGauge } from '../src/widget/gauge';

const MESSAGE_TRACKING_SITES: ReadonlySet<SiteId> = new Set(['claude']);

export default defineContentScript({
  matches: [
    'https://claude.ai/*',
    'https://chatgpt.com/*',
    'https://gemini.google.com/*',
  ],
  main(ctx) {
    const adapter = detectAdapter(new URL(location.href));
    if (!adapter) return;

    const gauge = mountGauge(adapter);
    if (!gauge || !MESSAGE_TRACKING_SITES.has(adapter.id)) return;

    const observer = observeMessages(adapter, {
      onTotals: (totals) => gauge.setEstimate(totals),
    });
    gauge.setEstimate(observer.tracker.totals());

    ctx.addEventListener(window, 'wxt:locationchange', () => observer.rebaseline());
    ctx.onInvalidated(() => observer.stop());
  },
});
