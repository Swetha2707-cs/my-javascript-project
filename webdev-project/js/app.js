const ed = $('editor');
const SAMPLE = "Hello world. This is a test!\n\nStudents don't always write clearly. Well-known tools help: see https://example.com for 25 ideas.\n\nதமிழ் ஒரு அழகான மொழி. हिन्दी एक सुंदर भाषा है।";
const session = store.get('ta:session', {});
let { undo = [], redo = [] } = store.get('ta:history', {});
let timer, burst, tab = 'frequency';

ed.value = session.text || '';
$('stops').value = (session.stopWords || DEFAULT_STOPWORDS).join(' ');
for (const k of ['ignoreCase', 'ignoreNumbers']) if (session.options) $(k).checked = session.options[k];
const say = m => $('msg').textContent = m;
const options = () => ({ ignoreCase: $('ignoreCase').checked, ignoreNumbers: $('ignoreNumbers').checked, useStop: $('useStop').checked, stops: new Set(tokenize($('stops').value.toLowerCase())) });

function save() {
  const o = options();
  const ok = store.set('ta:session', { text: ed.value, options: { ignoreCase: o.ignoreCase, ignoreNumbers: o.ignoreNumbers }, stopWords: [...o.stops], lastSaved: Date.now() });
  if (!store.set('ta:history', { undo, redo }) || !ok) say('Text is too large to save in this browser. Download a copy.');
}
function update() {
  const r = analyse(ed.value);
  renderStats(r);
  if (tab === 'frequency') renderBars('freq', ngrams(ed.value, 1, options()));
  if (tab === 'ngrams') { renderBars('bi', ngrams(ed.value, 2, options())); renderBars('tri', ngrams(ed.value, 3, options())); }
  if (tab === 'readability') renderReadability(r);
  if (tab === 'find') search(false);
  save();
}
const later = () => { clearTimeout(timer); timer = setTimeout(update, 300); };

function remember() { undo.push(ed.value); if (undo.length > 20) undo.shift(); redo = []; }
function setText(value) { if (value === ed.value) return; remember(); burst = null; ed.value = value; update(); }
function step(from, to) {
  if (!from.length) return say('Nothing more to undo or redo.');
  to.push(ed.value); ed.value = from.pop(); burst = null; update();
}
// Typing within one second is grouped into a single undo step
ed.addEventListener('beforeinput', e => {
  if (e.inputType.startsWith('history')) { e.preventDefault(); e.inputType === 'historyUndo' ? step(undo, redo) : step(redo, undo); return; }
  if (!burst) remember();
  clearTimeout(burst); burst = setTimeout(() => burst = null, 1000);
});
ed.addEventListener('input', later);
for (const id of ['ignoreCase', 'ignoreNumbers', 'useStop', 'stops', 'find', 'repl', 'regex', 'caseSens']) $(id).addEventListener('input', later);

function range() { const { selectionStart: a, selectionEnd: b } = ed; return a === b ? [0, ed.value.length] : [a, b]; }
function transform(fn) {
  const [a, b] = range(), selected = ed.selectionStart !== ed.selectionEnd;
  const out = fn(ed.value.slice(a, b));
  setText(ed.value.slice(0, a) + out + ed.value.slice(b));
  if (selected) ed.setSelectionRange(a, a + out.length);
}

// Regex runs in a worker so a slow pattern can be stopped instead of freezing the page
const workerCode = `onmessage = ({data: d}) => { try {
  const src = d.regex ? d.find : d.find.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
  const re = new RegExp(src, 'gu' + (d.caseSens ? '' : 'i') + 'm');
  const matches = [...d.text.matchAll(re)].map(m => [m.index, m[0].length]);
  const out = d.replace ? d.text.replace(re, d.regex ? d.repl : () => d.repl) : null;
  postMessage({matches, out});
} catch (e) { postMessage({error: e.message}); } };`;
const workerURL = URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' }));
let worker, killer;
function search(replace) {
  worker?.terminate(); clearTimeout(killer);
  const [a, b] = range(), whole = ed.value, text = whole.slice(a, b), find = $('find').value;
  if (!find) { $('count').textContent = 'Type something to find.'; $('preview').textContent = ''; return; }
  worker = new Worker(workerURL);
  killer = setTimeout(() => { worker.terminate(); $('count').textContent = 'Pattern took too long and was stopped. Simplify it.'; }, 1500);
  worker.onmessage = ({ data }) => {
    clearTimeout(killer); worker.terminate();
    if (data.error) { $('count').textContent = 'Invalid pattern: ' + data.error; $('preview').textContent = ''; return; }
    if (ed.value !== whole) return;
    if (replace) { setText(whole.slice(0, a) + data.out + whole.slice(b)); say(`Replaced ${data.matches.length} matches. Undo reverses it.`); return; }
    $('count').textContent = `${data.matches.length} matches`;
    renderMatches(text, data.matches);
  };
  worker.postMessage({ text, find, repl: $('repl').value, regex: $('regex').checked, caseSens: $('caseSens').checked, replace });
}

function csv() {
  const rows = ngrams(ed.value, 1, options()).map(([w, c]) => `"${w.replace(/"/g, '""')}",${c}`);
  download('word-frequency.csv', '\ufeffword,count\n' + rows.join('\n'), 'text/csv;charset=utf-8');
}
function report() {
  update();
  const r = analyse(ed.value), top = ngrams(ed.value, 1, options()).slice(0, 50);
  renderReadability(r);
  $('report').innerHTML = `<h1>Text analysis report</h1>${$('stats').innerHTML}${$('read').innerHTML}<h2>Top words</h2><ol>${top.map(([w, c]) => `<li>${esc(w)}: ${c}</li>`).join('')}</ol>`;
  window.print();
}
function showTab(name) {
  tab = name;
  document.querySelectorAll('.panel').forEach(p => p.hidden = p.id !== 'p-' + name);
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  update();
}

const keys = {}, labels = [];
function add(parent, label, code, run, shift = false) {
  const hint = `Alt+${shift ? 'Shift+' : ''}${code.replace(/Key|Digit/, '')}`;
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.title = hint; b.onclick = run;
  $(parent).append(b);
  keys[(shift ? 'S' : '') + code] = run; labels.push(`<li>${label}: ${hint}</li>`);
  return b;
}
add('toolbar', 'Paste', 'KeyV', async () => { try { const t = await navigator.clipboard.readText(); const [a, b] = [ed.selectionStart, ed.selectionEnd]; setText(ed.value.slice(0, a) + t + ed.value.slice(b)); } catch { say('Clipboard blocked. Press Ctrl+V in the editor.'); } });
add('toolbar', 'Load file', 'KeyO', () => $('file').click(), true);
add('toolbar', 'Sample text', 'KeyS', () => setText(SAMPLE), true);
add('toolbar', 'Clear', 'KeyX', () => setText(''), true);
add('toolbar', 'Undo', 'KeyU', () => step(undo, redo), true);
add('toolbar', 'Redo', 'KeyR', () => step(redo, undo), true);
['frequency', 'ngrams', 'readability', 'format', 'find', 'lines', 'export'].forEach((t, i) => add('tabs', cap(t), 'Digit' + (i + 1), () => showTab(t)).dataset.tab = t);
FORMATS.forEach(([group, label, code, fn]) => add('g-' + group, label, code, () => transform(fn)));
add('g-find', 'Replace all', 'Enter', () => search(true));
add('g-export', 'Copy text', 'KeyC', () => navigator.clipboard.writeText(ed.value).then(() => say('Copied.'), () => say('Copy blocked. Select the text and press Ctrl+C.')), true);
add('g-export', 'Download .txt', 'KeyD', () => download('processed-text.txt', ed.value, 'text/plain;charset=utf-8'), true);
add('g-export', 'Download CSV', 'KeyF', csv, true);
add('g-export', 'Print report', 'KeyP', report, true);
keys.KeyH = () => $('help').showModal();
$('helpBtn').onclick = keys.KeyH;
$('keys').innerHTML = '<li>Undo: Ctrl+Z, redo: Ctrl+Y</li>' + labels.join('');

document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), inEditorOrPage = e.target === ed || !e.target.matches('input, textarea');
  if ((e.ctrlKey || e.metaKey) && !e.altKey && inEditorOrPage && (k === 'z' || k === 'y')) {
    e.preventDefault();
    k === 'y' || e.shiftKey ? step(redo, undo) : step(undo, redo);
  } else if (e.altKey && !e.ctrlKey) {
    const run = keys[(e.shiftKey ? 'S' : '') + e.code];
    if (run) { e.preventDefault(); run(); }
  }
});
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (!/\.(txt|md|csv)$/i.test(f.name) || f.size > 2 * 1024 * 1024) return say('Choose a .txt, .md or .csv file up to 2 MB.');
  setText((await f.text()).replace(/\r\n/g, '\n')); say(`Loaded ${f.name} as UTF-8.`);
};
showTab('frequency');
