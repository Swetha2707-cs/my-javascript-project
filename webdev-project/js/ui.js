const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderStats(r) {
  const names = { chars: 'Characters', noSpaces: 'Without spaces', words: 'Words', sentences: 'Sentences', paragraphs: 'Paragraphs', lines: 'Lines', unique: 'Unique words', minutes: 'Reading minutes', longest: 'Longest word', avgWord: 'Avg word length', avgSentence: 'Words per sentence' };
  $('stats').innerHTML = Object.entries(names).map(([k, n]) => `<div><dt>${n}</dt><dd>${esc(r[k] === '' ? '-' : r[k])}</dd></div>`).join('');
}
function renderBars(id, rows) {
  const top = rows.slice(0, 50), max = top[0]?.[1] || 1;
  $(id).innerHTML = top.map(([w, c]) => `<div class="row"><span>${esc(w)}</span><div class="meter" style="width:${c / max * 100}%"></div><b>${c}</b></div>`).join('') || '<p>Nothing to count yet. Add some text.</p>';
}
function renderReadability(r) {
  if (!r.words) { $('read').innerHTML = '<p>Add some text to see scores.</p>'; return; }
  const g = Math.max(0, Math.round(r.grade));
  const level = r.ease >= 70 ? 'Easy to read' : r.ease >= 60 ? 'Plain English' : r.ease >= 30 ? 'Difficult' : 'Very difficult';
  $('read').innerHTML = `<h3>Flesch Reading Ease: ${r.ease}</h3><p>${level}</p><p><small>206.835 − 1.015 × (words/sentences) − 84.6 × (syllables/words)</small></p>
    <h3>Flesch–Kincaid Grade: ${r.grade}</h3><p>Grade ${g}, readable by about a ${g + 5}-year-old.</p><progress max="18" value="${g}" aria-label="Grade level"></progress><p><small>0.39 × (words/sentences) + 11.8 × (syllables/words) − 15.59</small></p>
    <h3>Gunning Fog: ${r.fog}</h3><p><small>0.4 × (words/sentences + 100 × complex/words)</small></p><p>These formulas are designed for English text.</p>`;
}
function renderMatches(text, matches) {
  let out = '', last = 0;
  for (const [i, len] of matches.slice(0, 1000)) {
    out += esc(text.slice(last, i)) + `<mark>${esc(text.slice(i, i + len))}</mark>`;
    last = i + len;
  }
  $('preview').innerHTML = out + esc(text.slice(last));
}
function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
