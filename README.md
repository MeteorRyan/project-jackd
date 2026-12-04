# Jackd

A simple, offline workout tracker for Android, built around one training program ([program.json](program.json)). See [SPEC.md](SPEC.md).

- Vite + React + TypeScript, Dexie (IndexedDB), installable PWA, hosted on GitHub Pages (auto-deploys on push to main)
- All data stays on the phone. Back it up from Settings → Export backup.

```sh
npm install
npm run dev      # local dev server
npm test         # logic tests
npm run build    # production build in dist/
node scripts/make-icons.mjs   # regenerate app icons
```
