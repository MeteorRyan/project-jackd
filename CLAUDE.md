# Jackd — project rules

An offline workout tracker PWA for one person on an **Android** phone (Chrome). The spec is in [SPEC.md](SPEC.md) and the program data is in [program.json](program.json).

## Priorities (in order; a higher one always wins)

1. **Effective and as easy to use as possible. Absolutely simple.** The app is used one-handed, mid-set, with sweaty hands. Every change is judged first by whether it makes logging and tracking faster and clearer:
   - Logging a set with correct pre-filled values takes **one tap** (✓).
   - Tap targets are ≥ 48px. Number fields open the numeric keypad.
   - Every screen has one obvious primary action. Nothing needs explaining.
   - No new settings, options, modals or screens unless they remove more friction than they add. When in doubt, leave it out.
2. **Aesthetics, a close second.** The app should look clean, polished and good: dark theme, consistent spacing, clear type hierarchy, tokens from `src/styles.css`. Never trade away simplicity or speed for looks.
3. Everything else: features, code elegance, cleverness.

## Required checks

- After **any** change to UI or user flow (anything in `src/screens`, `src/components`, `src/styles.css`, or interaction logic), run the **`ux-guardian`** agent on the change and fix what it flags before committing. Its verdict outranks feature requests unless the user explicitly overrides it.
- Run `npm test` and `npm run build` before committing.
- Weights are stored in **lbs** and converted only for display.

## Working style

- Carry work as far as possible on your own (build, test, commit, push), and keep replies to the user short.
