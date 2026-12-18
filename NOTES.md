# Ash 1% — notes

A one-page workout app for Ash, built as a Home Screen web app (GitHub Pages).
Plain HTML/CSS/JS, no framework. Data is saved on her phone only (localStorage).

Live: https://vdrivni.github.io/Ash-1percent/

## How to change it
- Edit files in `src/` (`styles.css`, `js/*.js`, `index.html`, `sw.js`).
- Run `python3 build.py` → writes `index.html` (everything inlined) and `sw.js` (new cache version).
- Commit both `src/` and the built files. Script order: core, render, swipe, sheets, timer, settings, main.

## Features
- **Intro**: "Welcome Ash! / Let's get to work!" plays on open until she picks today's workout. Tap to skip. Each layout has its own intro.
- **Start screen**: "What are we training today?" with her workouts as tiles, plus "Build my own today". No fixed schedule — any workout, any day.
- **Workout screen**: Warm-up → Ab circuit → the day's workout → Cardio.
  - Swipe right = done, swipe left = skip. Tap = details (set bubbles, optional weight, done/skip/reset).
  - Tapping a set bubble starts the auto rest timer (settings: on/off, 45/60/90/120s).
  - Switch workouts any time with the chips/tabs at the top.
  - "+ Add workout" adds an exercise for today (optionally saves it to that workout).
  - "Build my own today" → custom day, with "Save as a workout".
  - All done → "Done for today" message.
  - Today's pick is remembered until midnight; at midnight it goes back to the start screen.
- **Layouts** (cog → Layout): Bubble Pop (Fredoka), Focus Mode (Oswald + DM Sans, one big "Up next" card), Journal (Fraunces + DM Sans).
- **Timer** (round stopwatch button, bottom right): Timer | HIIT toggle.
  - Timer: rest countdown, quick times, −15/+15, pause. Button turns into a live pill while running.
  - HIIT: work / rest / rounds, presets (Sprints 30/30×10, Tabata 20/10×8, StairMaster 60/30×6), save your own.
    Start → full screen, colour changes for work vs rest, 3-2-1 beeps, keeps the screen awake. Turn the phone sideways for a landscape view.
- **Settings (cog)**: layout, edit workouts, warm-up / ab circuit (rounds) / cardio, timer options, beeps, HIIT presets,
  past workouts, "Copy my workouts for Claude", backup / restore, replay intro, clear today.
- **Backup** files are named `Ash 1% Backup MM-DD-YYYY h.mm PM.json` (iPhone share sheet → Save to Files).
- Works offline after the first load (service worker). New versions load the next time she opens the app with internet.

## Data (`localStorage["ash1p.v1"]`)
- `cfg`: layout, autoRest, restSec, sound
- `plan`: `warmup[]`, `abs {rounds, ex[]}`, `cardio[]`, `workouts[{id,name,ex[{id,n,m}]}]` — `m` is free text like "4 × 12" (leading number = sets)
- `hiit[]` presets, `hiitCur` current HIIT settings
- `days["YYYY-MM-DD"]`: `w` (workout id or "custom"), `st {itemId: "d"|"s"}`, `wt {itemId: "65 lb"}`, `sets {itemId: n}`, `extra[]` (added today)
- Timer state is separate: `localStorage["ash1p.timer"]` (survives closing the app).

## iPhone notes
- Web apps can't vibrate on iPhone, so alerts are beeps. With the silent switch on, beeps may not play.
- If the phone locks mid-timer, the timer still keeps the right time and catches up when she opens it again.

## Not yet / ideas
- Full ab circuit (only tuck-ins for now), her real warm-up and cardio — editable in the cog.
- Screenshot import of a workout list (Tesseract.js), coach notes, streaks.

## Changes
- 2026-12-18 — v1: first build (3 layouts, intros, swipe, sets/weights, rest timer, full-screen HIIT portrait + landscape, settings, history, copy for Claude, backup).
