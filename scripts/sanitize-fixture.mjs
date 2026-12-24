import { readFileSync, writeFileSync } from 'node:fs';
import { Window } from 'happy-dom';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/sanitize-fixture.mjs <path-to-html-file>');
  process.exit(1);
}

const DROP_ELEMENTS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'TEMPLATE',
]);
const KEEP_ATTRS = new Set([
  'class', 'id', 'role', 'hidden', 'disabled', 'contenteditable', 'spellcheck', 'dir', 'lang', 'type',
]);
const KEEP_PREFIXES = ['aria-', 'data-'];
const SUSPICIOUS_VALUE = /(?:https?:|blob:|data:|file:|\/\/|@)/i;
const PROSE_PUNCTUATION = /[.,?!;:|]/;
const looksLikeProse = (value) => {
  const tokens = value.trim().split(/\s+/);
  return tokens.length > 4 || PROSE_PUNCTUATION.test(value);
};

const html = readFileSync(file, 'utf8');
const { document } = new Window();
document.body.innerHTML = html;

let elements = 0;
let textsReplaced = 0;
let attrsRemoved = 0;
let attrsNeutralised = 0;

const walk = (node) => {
  if (node.nodeType === 3) {
    if (node.nodeValue && node.nodeValue.trim() !== '') {
      node.nodeValue = 'Example text';
      textsReplaced += 1;
    }
    return;
  }
  if (node.nodeType !== 1) return;

  const el = node;
  elements += 1;

  if (DROP_ELEMENTS.has(el.tagName)) {
    el.remove();
    return;
  }

  for (const attr of [...el.attributes]) {
    const name = attr.name.toLowerCase();
    const keep = KEEP_ATTRS.has(name) || KEEP_PREFIXES.some((prefix) => name.startsWith(prefix));
    if (!keep) {
      el.removeAttribute(attr.name);
      attrsRemoved += 1;
    } else {
      const isWordingAttr = name.startsWith('aria-') || name.startsWith('data-');
      if (
        attr.value.length > 120 ||
        SUSPICIOUS_VALUE.test(attr.value) ||
        (isWordingAttr && looksLikeProse(attr.value))
      ) {
        el.setAttribute(attr.name, 'example');
        attrsNeutralised += 1;
      }
    }
  }

  for (const child of [...el.childNodes]) walk(child);
};

for (const child of [...document.body.childNodes]) walk(child);

writeFileSync(file, document.body.innerHTML, 'utf8');
console.log(`Sanitized ${file}`);
console.log(`  elements kept: ${elements}`);
console.log(`  text nodes replaced with "Example text": ${textsReplaced}`);
console.log(`  attributes removed: ${attrsRemoved}`);
console.log(`  long/URL attribute values neutralised: ${attrsNeutralised}`);
console.log('  Review the file once for any remaining names or emails before continuing.');
