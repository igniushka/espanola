# Verbos

A small game for practising Spanish verb endings. It shows an English phrase with one verb marked, and you type that verb in Spanish. **Hint** shows the infinitive.

- 141 regular -ar, -er and -ir verbs and 40 irregular ones (ser, ir, tener, stem-changers, spelling changes). Either kind can be switched off at the bottom of the Guide.
- Latin American Spanish by default, with no vosotros. Choosing Spain in the Guide adds vosotros to every tense.
- 16 tenses and moods, switched on and off in the Guide.
- Endings you miss come back more often. Progress is saved in the browser.
- Works offline once opened, and can be added to a phone's Home Screen.

## Files

- `index.html`: the screen.
- `core.js`: verbs, conjugation, phrase building, answer checking, and what to ask next.
- `sw.js`, `manifest.webmanifest`, `icons/`: offline support and the Home Screen icon.

## Run it

Open `index.html` in a browser. Offline support needs the page to be served over http, for example:

```bash
python3 -m http.server 8765
```

## Tests

```bash
node --test test/core.test.mjs
```
