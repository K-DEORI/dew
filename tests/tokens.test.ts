import { describe, expect, it } from 'vitest';
import { countTextTokens } from '../src/core/tokens';

describe('token counting', () => {
  it('returns zero for empty or whitespace-only text', () => {
    expect(countTextTokens('')).toBe(0);
    expect(countTextTokens('   \n\t ')).toBe(0);
  });

  it('counts a simple prompt', () => {
    expect(countTextTokens('Hello world')).toBeGreaterThan(0);
  });

  it('counts more tokens for longer text', () => {
    const short = countTextTokens('Hi');
    const long = countTextTokens('Hi there, can you explain how tokenizers split text into pieces?');
    expect(long).toBeGreaterThan(short);
  });
});
