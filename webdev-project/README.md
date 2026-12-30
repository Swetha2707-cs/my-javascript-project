# Text Analyzer and Formatter
Plain HTML, CSS and JavaScript. No frameworks or libraries. Works offline.

## Run
Open `index.html`, or use Live Server in VS Code.

## Files
- `js/analyzer.js` tokenisation, statistics, readability, n-grams
- `js/format.js` case, cleaning and line operations
- `js/ui.js` rendering; `js/app.js` events, undo/redo, find and replace, export
- `js/storage.js` localStorage helpers; `js/stopwords.js` default list

## Formulas
See `pages/about.html`. Syllable counting is a heuristic and the scores suit English only.

## Test cases
- "Hello world. This is a test!" gives 6 words and 2 sentences.
- Empty input shows zeros, never NaN.
- Regex find `(\w+) (\w+)`, replace `$2 $1`.
- Regex `(` shows an error.
- Regex `(a+)+$` on 40 letters "a" followed by "!" is stopped by the time limit.

## Deploy
Netlify or Vercel: import the repository; no build command; publish the root folder.
