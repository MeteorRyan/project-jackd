# Workout Tracker — Spec

A very simple, free, Hevy-style workout tracker built around one specific training program. Mobile-first, used one-handed at the gym.

## Stack

- Vite + React + TypeScript
- Dexie.js (IndexedDB) for all storage. No backend, no login.
- PWA: installable to the Android home screen via Chrome, fully offline (service worker + web manifest)
- Simple charts: a tiny library such as Recharts, or hand-drawn SVG

## Seed data

`program.json` in the project root is the source of truth for the program: global settings, weekly schedule, exercise library (with region, equipment, muscles, type) and six routines built from superset groups.

- On first launch, import `program.json` into IndexedDB.
- Routines stay editable in the app after import. Add a "Reset program to default" option in Settings.
- Exercise `type` decides what each set logs:
  - `weight_reps`: weight + reps
  - `reps_only`: reps (bodyweight; optional added weight)
  - `duration`: seconds. `perSide: true` logs left and right separately.

## Screens

### 1. Today (home)
- Shows today's scheduled routine from `schedule` as a big "Start" card: name, estimated minutes, number of working sets.
- Recovery days show "Active Recovery" / "Full Recovery" with an option to start any routine anyway.
- Saturday's routine is labeled **Optional**.
- Below that: this week's strip (Mon–Sun) showing done / missed / upcoming, and "Mandatory 3/4 · Optional 0/1".
- A "Start another routine" list that includes the on-demand Vanity Pump.

### 2. Live workout (the most important screen)
- Exercises are shown **grouped by superset** (A, B, C, D). Inside a group the order runs A1 set 1 → A2 set 1 → rest → A1 set 2 → A2 set 2 → rest, and so on.
- Each set row has a weight field, a reps field and a big ✓ button. Placeholders show **the same set from the last time this routine was done** (e.g. "50 × 11").
- Show the target rep range beside each exercise (e.g. "8–12").
- **Rest timer:** starts automatically when the *last* exercise in a group is checked off, using that group's `restSec`. There is no rest timer between A1 and A2 (that's the 0–20s transition). Show a large countdown with +15s / skip, and vibrate (where supported) when it ends.
- **Rounds adjustable:** before or during a workout, the user can drop a group (or the whole workout) to 2 rounds instead of 3.
- **Split superset:** a per-group toggle that runs the exercises straight instead of alternating (all sets of A1, then all of A2) for when equipment is taken.
- **Warm-up sets:** an "add warm-up set" option per exercise. These are logged but excluded from working-set counts, progression and volume.
- Elapsed workout timer, plus Finish / Discard. Finishing shows a summary: duration, working sets, total volume (lbs) and any PRs.
- Workouts in progress survive closing the app.

### 3. Progression (double progression)
For each `weight_reps` exercise, based on its most recent session in **this routine**:
- **All working sets hit `repMax`** → suggest increasing weight. The increment comes from the exercise `region`: upper = +2.5–5 lbs, lower = +5–10 lbs. Pre-fill the smallest increment and show a small "↑ Increase" badge.
- **Within the range** → keep the weight and try to add reps.
- **Below `repMin` on 2 sessions in a row** → suggest reducing the weight.
- Suggestions pre-fill the weight but are never forced.

### 4. History
- A list of completed workouts (date, routine, duration, sets, volume), with a detail view and editing of past sets.

### 5. Exercise detail
- Best set, estimated 1RM, and a line chart of top working weight over time.
- Recent sessions across all routines that use this exercise.

### 6. Weekly volume
- Working sets per muscle group this week, computed from the `muscles` tags on completed sets. Optional-workout sets are shown in a lighter shade.
- Count every listed muscle (so leg press counts for quads and glutes).

### 7. Settings
- lbs / kg (default lbs)
- Edit routines and the schedule
- JSON export / import for full backup (workouts + program)
- Reset program to default

## Design priorities

**Fundamental requirement:** the app must be as effective and as easy to use as possible. It must be absolutely simple. Every screen and feature is judged first by whether it makes logging and tracking faster and clearer. **Aesthetics are a close second:** it should look clean, polished and good, but never at the cost of simplicity or speed.

- Big tap targets (≥ 48px) that work with sweaty hands; numeric keypad for inputs.
- Logging a set should take at most 2 taps when the pre-filled values are right: tap ✓.
- Dark mode by default.
- Keep everything else minimal. When in doubt, leave it out.

## Out of scope for v1

Accounts and sync, social features, step tracking, Health Connect / Google Fit, plate calculator, body measurements.

## How to work

Start by proposing the Dexie data model (tables, keys, indexes) and the screen/component list. Wait for approval, then build in this order: seed import → Today → Live workout → History → Progression → Exercise detail → Weekly volume → Settings/export → PWA install.
