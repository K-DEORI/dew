# AI Fuel Gauge: development plan

## Your role
You are building a browser extension with me. Work on **one phase at a time**.

## Working rules
1. Before coding, list the files you will create or change.
2. Do only the current phase. Then stop, tell me how to test it, and wait for "next".
3. Run type check, tests and build before saying a phase is done. Report real output.
4. Never invent CSS selectors or site page structure. Ask me to paste a sample of the HTML, remove private text from it, and save it as a test fixture.
5. Check current documentation for WXT and other libraries instead of relying on memory.
6. Ask before adding a dependency or permission.
7. After each phase, suggest a Git commit message and update `README.md`.
8. I use Windows 11, VS Code and PowerShell. Give commands one at a time and say which folder to run them in.

## Product
A floating button on `claude.ai`, `chatgpt.com` and `gemini.google.com`.
- Hover or keyboard focus opens a fuel gauge; moving away collapses it.
- Click pins it open; click again releases it.
- Minimise turns it into a small edge tab, and this is remembered.
- It detects the current site and keeps usage history.

## Data honesty (must follow)
- **Official:** a percentage and reset time shown by the provider's own page. Display "Official" with the time it was read.
- **Estimated:** tokens counted from visible prompts and replies, measured against a daily budget that I set. Display "Estimated".
- Never present an estimate as the provider's real remaining quota.
- If a value cannot be read, show "Unavailable". Never show a made-up number.
- Do not call undocumented internal APIs, read cookies or automate page actions.

## Tech stack
- WXT, TypeScript (strict), Manifest V3
- Plain DOM in a Shadow DOM, SVG and CSS (no React)
- `gpt-tokenizer` for estimates (approximate, especially for Claude and Gemini)
- `chrome.storage.local` for settings, IndexedDB with Dexie for history
- Chart.js for history charts (Phase 6)
- Vitest for tests
- No backend

## Structure
```
entrypoints/   content.ts, background.ts, options/
src/adapters/  types.ts, claude.ts, chatgpt.ts, gemini.ts
src/widget/    gauge.ts, gauge.css
src/core/      tokens.ts, history.ts, settings.ts
tests/         fixtures/, *.test.ts
```

Every site adapter implements:
```ts
interface SiteAdapter {
  id: "claude" | "chatgpt" | "gemini";
  matches(url: URL): boolean;
  readMessages(doc: Document): { id: string; role: "user" | "assistant"; text: string }[];
  readUsage(doc: Document): { percentUsed: number; resetsAt?: string } | null;
}
```

## Phases

### Phase 1: setup and widget
Create the WXT project. Port my existing `content.js` (if it is in this folder) with the same behaviour and a sample value. Below 25% fuel, the percentage text turns red.
**Done when:** hover, pin, minimise, restore and remembered state work on all three sites.

### Phase 2: site detection
Add the adapter interface and hostname detection. Show the site name in the gauge.
**Done when:** unit tests cover each hostname and an unknown one.

### Phase 3: message reading and estimates (one site first)
Read messages with `MutationObserver`, debounced. Count a streamed reply only after it finishes. Deduplicate by message id, and do not count old messages when a chat is reopened.
**Done when:** fixture tests pass, and reloading the page does not increase the count.

### Phase 4: storage and daily budget
Save `{ day, site, inputTokens, outputTokens, messages }` using the local date. Never save chat text. Add an options page for the daily budget per site and a "Delete all history" button.
**Done when:** totals survive a browser restart, reset on a new day and stay correct with two tabs open.

### Phase 5: official usage
On each provider's usage page, read the displayed percentage and reset time, then cache them with a timestamp. Show them as stale after the reset time passes. Skip a site that does not show this.
**Done when:** fixture tests cover present, missing and changed layouts.

### Phase 6: history view
Show the last 7 and 30 days per site with Chart.js on the options page. Add CSV export.

### Phase 7: remaining sites and polish
Add the other two adapters one at a time. Check dark and light themes, reduced motion, keyboard use and narrow windows. Finish the README with setup, privacy and limitations.

## Start
Read this whole file, ask me any blocking questions, then propose the Phase 1 file list.

## Visual design (replaces the needle gauge in Phase 1)
Port `fuel-gauge-v2/content.js` instead of the older `content.js`.
- A liquid tank: two moving waves whose height is the fuel left.
- Colours: navy `#0a2239`; teal `#2ee6c5` above 50%, amber `#ffc15e` above 20%, coral `#ff6b6b` otherwise (replaces the red text below 25%).
- Hover shows today's summary; click also shows past days for the current site only.
- Respect reduced motion.
