import { countTokens } from 'gpt-tokenizer';

export function countTextTokens(text: string): number {
  if (text.trim() === '') return 0;
  return countTokens(text);
}
