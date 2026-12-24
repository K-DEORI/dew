import type { SiteId } from '../adapters/types';

export type FuelColor = '#2ee6c5' | '#ffc15e' | '#ff6b6b';

export interface SiteSample {
  left: number;
  used: number;
  budget: number;
  sessions: readonly (readonly [label: string, tokens: number])[];
}

// SAMPLE DATA: replace with real readings in later phases.
export const SITE_SAMPLES: Record<SiteId, SiteSample> = {
  claude: {
    left: 66,
    used: 34000,
    budget: 100000,
    sessions: [
      ['Today', 34000],
      ['Yesterday', 71000],
      ['Mon', 22000],
      ['Sun', 48000],
    ],
  },
  chatgpt: {
    left: 42,
    used: 58000,
    budget: 100000,
    sessions: [
      ['Today', 58000],
      ['Yesterday', 30000],
      ['Mon', 64000],
      ['Sun', 12000],
    ],
  },
  gemini: {
    left: 14,
    used: 86000,
    budget: 100000,
    sessions: [
      ['Today', 86000],
      ['Yesterday', 9000],
      ['Mon', 41000],
      ['Sun', 27000],
    ],
  },
};

export function getSample(site: SiteId): SiteSample {
  return SITE_SAMPLES[site];
}

// teal = fine, amber = getting low, coral = nearly empty
export function fuelColor(percentLeft: number): FuelColor {
  if (percentLeft > 50) return '#2ee6c5';
  if (percentLeft > 20) return '#ffc15e';
  return '#ff6b6b';
}

export function formatTokens(n: number): string {
  return `${Math.round(n / 1000)}k`;
}
