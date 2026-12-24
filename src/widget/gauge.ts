import { browser } from '#imports';
import { SITE_NAMES } from '../adapters/detect';
import type { SiteAdapter } from '../adapters/types';
import type { UsageTotals } from '../core/tracker';
import css from './gauge.css?inline';
import { formatTokens, fuelColor, getSample } from './sample';

const HOST_ID = 'ai-fuel-gauge-host';
const WAVE_PATH = 'M0 0q25-7 50 0t50 0t50 0t50 0V120H0Z';
const CLOSE_DELAY_MS = 300;

export interface GaugeHandle {
  setEstimate(totals: UsageTotals): void;
}

export function mountGauge(adapter: SiteAdapter): GaugeHandle | undefined {
  if (document.getElementById(HOST_ID)) return undefined;

  const sample = getSample(adapter.id);
  const siteName = SITE_NAMES[adapter.id];

  const color = fuelColor(sample.left);
  const host = document.createElement('div');
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = css;

  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  wrap.style.setProperty('--fuel-color', color);

  const rows = sample.sessions
    .map(([day, tokens]) => {
      const width = Math.min(100, (tokens / sample.budget) * 100);
      return `<div class="row"><span>${day}</span>
        <div><div class="bar" style="width:${width}%"></div></div><span>${formatTokens(tokens)}</span></div>`;
    })
    .join('');

  wrap.innerHTML = `
    <div class="panel" id="gauge-panel">
      <strong>${siteName}</strong> <span class="muted">sample data</span>
      <div>${formatTokens(sample.used)} used, ${formatTokens(sample.budget - sample.used)} left today</div>
      <div class="muted estimate" hidden></div>
      <div class="more">
        <div class="muted">Past days (tokens)</div>
        ${rows}
        <button class="min" type="button">Minimise</button>
      </div>
    </div>
    <button class="tank" type="button" aria-controls="gauge-panel" aria-expanded="false"
      aria-label="${siteName}: ${sample.left}% left. Show details">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
        <g class="level" fill="${color}">
          <path class="wave back" d="${WAVE_PATH}" transform="translate(0 -4)"/>
          <path class="wave" d="${WAVE_PATH}" opacity=".85"/>
        </g>
      </svg>
      <span class="read"><b>${sample.left}%</b>left</span>
    </button>
    <button class="tab" type="button" aria-label="Restore fuel gauge">${sample.left}%</button>`;

  root.append(style, wrap);
  document.documentElement.append(host);

  const $ = <T extends Element>(selector: string): T => {
    const el = wrap.querySelector<T>(selector);
    if (!el) throw new Error(`Missing gauge element: ${selector}`);
    return el;
  };
  const tank = $<HTMLButtonElement>('.tank');
  const tab = $<HTMLButtonElement>('.tab');
  const minimise = $<HTMLButtonElement>('.min');
  const level = $<SVGGElement>('.level');
  const estimate = $<HTMLDivElement>('.estimate');

  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const has = (className: string) => wrap.classList.contains(className);
  const set = (className: string, on: boolean) => {
    wrap.classList.toggle(className, on);
    if (className === 'open') tank.setAttribute('aria-expanded', String(on));
  };

  const close = () => {
    clearTimeout(closeTimer);
    set('open', false);
    set('pinned', false);
  };

  const scheduleClose = () => {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (!has('pinned')) close();
    }, CLOSE_DELAY_MS);
  };

  const open = () => {
    clearTimeout(closeTimer);
    if (!has('minimised')) set('open', true);
  };

  const setMinimised = (value: boolean) => {
    close();
    wrap.classList.toggle('minimised', value);
    void browser.storage.local.set({ minimised: value });
  };

  // fill the tank shortly after load, so it rises smoothly
  setTimeout(() => {
    level.style.transform = `translateY(${100 - sample.left}px)`;
  }, 100);

  wrap.addEventListener('mouseenter', open);
  wrap.addEventListener('mouseleave', scheduleClose);
  wrap.addEventListener('focusin', open);
  wrap.addEventListener('focusout', (event) => {
    const next = event.relatedTarget;
    if (next instanceof Node && wrap.contains(next)) return;
    scheduleClose();
  });

  tank.addEventListener('click', () => {
    open();
    set('pinned', !has('pinned'));
  });

  wrap.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && has('open')) close();
  });

  minimise.addEventListener('click', () => setMinimised(true));
  tab.addEventListener('click', (event) => {
    setMinimised(false);
    if (event.detail === 0) tank.focus();
  });

  void browser.storage.local
    .get('minimised')
    .then((stored) => {
      wrap.classList.toggle('minimised', Boolean(stored.minimised));
    })
    .catch(() => {
      // storage unavailable: keep the default expanded state
    });

  return {
    setEstimate(totals) {
      const total = totals.inputTokens + totals.outputTokens;
      estimate.textContent = `Estimated: ${total} tokens (${totals.inputTokens} in, ${totals.outputTokens} out)`;
      estimate.hidden = false;
    },
  };
}
