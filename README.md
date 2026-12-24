# AI Fuel Gauge

A floating usage widget for `claude.ai`, `chatgpt.com` and `gemini.google.com`, built with [WXT](https://wxt.dev), TypeScript (strict) and Manifest V3.

## Status

Phase 3 is complete for Claude. The content script reads Claude's visible prompts and replies, counts them with `gpt-tokenizer` (approximate), and shows an "Estimated: X tokens (in, out)" line in the panel. A streamed reply is only counted once its streaming flags clear; messages are deduplicated by Claude's message id; existing history is ignored on page load (the tracker waits for the chat to settle for 2 seconds before baselining) and after switching chats. ChatGPT and Gemini still show only sample data (`readMessages` returns `[]`, `readUsage` returns `null`).

Phases 1–2 behaviour remains: the adapters detect the current hostname and show the site name; hover or keyboard focus opens the summary; click (or Enter/Space) pins it open and reveals past days; Escape or moving away closes it. Minimise turns it into an edge tab, and that state is remembered with `chrome.storage.local` (no other permissions are requested).

## Setup

Requires Node.js 22+ and npm. Run from the project folder (`D:\dew`):

```powershell
npm install
npm run dev
```

`npm run dev` opens a Chrome window with the extension loaded. For a production build:

```powershell
npm run build
```

Then load `.output\chrome-mv3` as an unpacked extension from `chrome://extensions` (Developer mode → Load unpacked).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run WXT in development mode |
| `npm run build` | Build the Chrome MV3 extension into `.output\chrome-mv3` |
| `npm run typecheck` | Run TypeScript in strict mode (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests |

## Privacy and limitations

- Data honesty: percentages and history are still **sample data**, clearly labelled as such. The token line is labelled "Estimated" and counts only visible completed Claude messages; it is not a provider quota.
- The extension only requests the `storage` permission. It does not read cookies, call private APIs or automate page actions.
- Sample values (Claude 66%, ChatGPT 42%, Gemini 14%) are placeholders from the original prototype.
- Colours: teal above 50% left, amber above 20%, coral otherwise. Reduced-motion preferences are respected.
- Tests parse sanitized HTML fixtures in `tests/fixtures` (all visible text replaced with "Example text"); `scripts/sanitize-fixture.mjs` can scrub new fixtures.
- `content.js` and `PLAN copy.md` in the project root are the original prototype and plan, kept for reference; WXT ignores them.
