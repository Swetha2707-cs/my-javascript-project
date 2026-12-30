const perLine = fn => t => t.split('\n').map(fn).join('\n');
const onLines = fn => t => fn(t.split('\n')).join('\n');
const parts = s => tokenize(s.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/[_-]/g, ' ')).map(w => w.toLowerCase());
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
const num = s => { const n = parseFloat(s.replace(/,/g, '')); return Number.isNaN(n) ? Infinity : n; };

// [group, label, shortcut (Alt + key), function]
const FORMATS = [
  ['case', 'UPPER', 'KeyU', t => t.toUpperCase()],
  ['case', 'lower', 'KeyL', t => t.toLowerCase()],
  ['case', 'Sentence', 'KeyS', t => t.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase())],
  ['case', 'Title', 'KeyT', t => t.toLowerCase().replace(/(^|[\s("“-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())],
  ['case', 'camelCase', 'KeyC', perLine(l => parts(l).map((w, i) => i ? cap(w) : w).join(''))],
  ['case', 'PascalCase', 'KeyP', perLine(l => parts(l).map(cap).join(''))],
  ['case', 'snake_case', 'KeyN', perLine(l => parts(l).join('_'))],
  ['case', 'kebab-case', 'KeyK', perLine(l => parts(l).join('-'))],
  ['case', 'CONSTANT_CASE', 'KeyO', perLine(l => parts(l).join('_').toUpperCase())],
  ['clean', 'Trim lines', 'KeyM', perLine(l => l.trim())],
  ['clean', 'Collapse spaces', 'KeyG', t => t.replace(/[^\S\n]+/g, ' ')],
  ['clean', 'Remove blank lines', 'KeyB', onLines(a => a.filter(l => l.trim()))],
  ['clean', 'Remove extra blank lines', 'KeyE', t => t.replace(/\n(?:[^\S\n]*\n){2,}/g, '\n\n')],
  ['clean', 'Remove duplicate lines', 'KeyD', onLines(a => [...new Set(a)])],
  ['clean', 'Remove line breaks', 'KeyJ', t => t.replace(/\s*\n\s*/g, ' ')],
  ['clean', 'Strip HTML tags', 'KeyI', t => t.replace(/<\/?[a-z!][^>]*>/gi, '')],
  ['clean', 'Remove numbers', 'KeyR', t => t.replace(/\p{N}+/gu, '')],
  ['clean', 'Remove punctuation', 'KeyQ', t => t.replace(/\p{P}+/gu, '')],
  ['lines', 'Sort A→Z', 'KeyA', onLines(a => a.sort((x, y) => x.localeCompare(y)))],
  ['lines', 'Sort Z→A', 'KeyZ', onLines(a => a.sort((x, y) => y.localeCompare(x)))],
  ['lines', 'Sort by length', 'KeyW', onLines(a => a.sort((x, y) => x.length - y.length))],
  ['lines', 'Sort numerically', 'KeyY', onLines(a => a.sort((x, y) => num(x) === num(y) ? 0 : num(x) < num(y) ? -1 : 1))],
  ['lines', 'Reverse order', 'KeyX', onLines(a => a.reverse())],
  ['lines', 'Number lines', 'Digit0', onLines(a => a.map((l, i) => `${i + 1}. ${l}`))],
  ['lines', 'Shuffle', 'KeyF', onLines(a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })]
];
