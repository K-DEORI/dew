import { mountGauge } from '../src/widget/gauge';

export default defineContentScript({
  matches: [
    'https://claude.ai/*',
    'https://chatgpt.com/*',
    'https://gemini.google.com/*',
  ],
  main() {
    mountGauge();
  },
});
