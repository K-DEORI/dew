import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'AI Fuel Gauge',
    description: 'Floating fuel gauge showing AI usage on Claude, ChatGPT and Gemini.',
    permissions: ['storage'],
  },
});
