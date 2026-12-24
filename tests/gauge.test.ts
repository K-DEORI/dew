import { describe, expect, it } from 'vitest';
import { SITE_SAMPLES, formatTokens, fuelColor, getSample } from '../src/widget/sample';

describe('sample data', () => {
  it('has a sample for each supported hostname', () => {
    expect(Object.keys(SITE_SAMPLES).sort()).toEqual([
      'chatgpt.com',
      'claude.ai',
      'gemini.google.com',
    ]);
  });

  it('returns undefined for an unknown hostname', () => {
    expect(getSample('example.com')).toBeUndefined();
    expect(getSample('toString')).toBeUndefined();
  });

  it('uses the planned colour thresholds', () => {
    expect(fuelColor(100)).toBe('#2ee6c5');
    expect(fuelColor(51)).toBe('#2ee6c5');
    expect(fuelColor(50)).toBe('#ffc15e');
    expect(fuelColor(21)).toBe('#ffc15e');
    expect(fuelColor(20)).toBe('#ff6b6b');
    expect(fuelColor(0)).toBe('#ff6b6b');
  });

  it('formats token counts in thousands', () => {
    expect(formatTokens(34000)).toBe('34k');
    expect(formatTokens(86000)).toBe('86k');
  });
});
