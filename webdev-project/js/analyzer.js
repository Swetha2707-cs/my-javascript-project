// URLs first, then words. \p{M} keeps Tamil and Hindi vowel signs attached.
const TOKEN = /https?:\/\/[^\s<>"]*[^\s<>".,;:!?)]|[\p{L}\p{M}\p{N}\u200c\u200d]+(?:(?:['’\-]|(?<=\p{N})[.,](?=\p{N}))[\p{L}\p{M}\p{N}\u200c\u200d]+)*/gu;
const tokenize = t => t.match(TOKEN) || [];
const splitSentences = t => t.split(/[.!?।॥]+(?=\s|$)|\n\s*\n/).filter(s => tokenize(s).length);

function countSyllables(w) {               // heuristic, English only
  const word = w.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  const m = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

function analyse(text) {
  const words = tokenize(text), sentences = splitSentences(text).length;
  let syllables = 0, complex = 0, longest = '', letters = 0;
  for (const w of words) {
    const s = countSyllables(w);
    syllables += s; if (s >= 3) complex++;
    letters += [...w].length;
    if (!w.startsWith('http') && [...w].length > [...longest].length) longest = w;
  }
  const n = words.length, round = x => Number(x.toFixed(1));
  const r = {
    chars: [...text].length, noSpaces: [...text.replace(/\s/g, '')].length, words: n, sentences,
    paragraphs: text.split(/\n\s*\n/).filter(p => p.trim()).length,
    lines: text ? text.split('\n').length : 0,
    unique: new Set(words.map(w => w.toLowerCase())).size,
    minutes: round(n / 200), longest, avgWord: n ? round(letters / n) : 0,
    avgSentence: sentences ? round(n / sentences) : 0, ease: 0, grade: 0, fog: 0
  };
  if (n && sentences) {
    r.ease = round(206.835 - 1.015 * (n / sentences) - 84.6 * (syllables / n));
    r.grade = round(0.39 * (n / sentences) + 11.8 * (syllables / n) - 15.59);
    r.fog = round(0.4 * (n / sentences + 100 * complex / n));
  }
  return r;
}

function ngrams(text, size, opts) {
  const map = new Map();
  const groups = size === 1 ? [text] : splitSentences(text);
  for (const g of groups) {
    let words = tokenize(g);
    if (opts.ignoreCase) words = words.map(w => w.toLowerCase());
    if (opts.ignoreNumbers) words = words.filter(w => !/^[\p{N}.,]+$/u.test(w));
    for (let i = 0; i + size <= words.length; i++) {
      const part = words.slice(i, i + size);
      if (opts.useStop && part.every(w => opts.stops.has(w.toLowerCase()))) continue;
      const key = part.join(' ');
      map.set(key, (map.get(key) || 0) + 1);
    }
  }
  return [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
