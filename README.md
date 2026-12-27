<div align="center">

<img src="public/icons/icon-512.png" width="112" alt="Comeback logo: two hands framing a rectangle" />

# Comeback

**My own personal trainer, built for one tough stretch of college life.**

From late December to March I wanted to get serious about the gym, while classes, CAT exams and study pressure kept coming.
With only 3-4 days a week to train and never more than 90 minutes a session, I built an app that plans every workout around my timetable,
tells me exactly what to lift, and steps back on exam days so studies come first.

[**Open the live app**](https://kathir3520.github.io/comeback/) · [Try it with sample data](https://kathir3520.github.io/comeback/?demo&today=2027-02-15) · [See every exercise animation](https://kathir3520.github.io/comeback/#/gallery)

![React](https://img.shields.io/badge/React-19-20232a?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline-ff6a1a)
![Tests](https://img.shields.io/badge/tests-100%20passing-2ea043)
![Backend](https://img.shields.io/badge/backend-none-555)

</div>

<p align="center">
  <img src="docs/screenshots/today.png" width="24%" alt="Today screen on a gym day" />
  <img src="docs/screenshots/player.png" width="24%" alt="Workout player with animation, logged sets and rest timer" />
  <img src="docs/screenshots/calendar.png" width="24%" alt="Calendar with gym, rest and exam days" />
  <img src="docs/screenshots/progress.png" width="24%" alt="Progress charts" />
</p>

---

## Table of contents

1. [Why I built it](#why-i-built-it)
2. [The constraints](#the-constraints)
3. [How AI helped turn constraints into a plan](#how-ai-helped-turn-constraints-into-a-plan)
4. [What makes it smart](#what-makes-it-smart)
5. [Feature tour](#feature-tour)
6. [Architecture](#architecture)
7. [Quality and testing](#quality-and-testing)
8. [Run it yourself](#run-it-yourself)
9. [Install on a phone](#install-on-a-phone)
10. [Project timeline](#project-timeline)
11. [Roadmap](#roadmap)

---

## Why I built it

I'm a college student going back to the gym after a long break, and I gave myself one focused period, 28 December to 21 March, to build real strength while studying for exams. A personal trainer wasn't an option, and generic fitness apps didn't fit my situation:

- They assume a free calendar. Mine has **CAT 1 exams, study holidays, class Saturdays, a college fest** and **no gym on Tuesdays and Thursdays** during term.
- They push weight-loss messages and "burn fat" claims. My goal is a **lean, athletic body and my first pull-up**, built steadily, with no body-shaming.
- They hand beginners programs that are far too hard. My starting point was honest: **dumbbell bench 15 kg x 8-10, 2-3 push-ups, 0 pull-ups.**

So I wrote down my real constraints and built my own personal trainer: an app that follows them every day, so on busy days I just open it and train.

## The constraints

These are the rules I gave the project. Every one of them is enforced in code, not just written in a note.

| Area | Constraint | How the app enforces it |
| --- | --- | --- |
| Time | Gym at 4:00 pm, **never more than 90 minutes** | Session clock in the player; at **80 minutes** it suggests going to the cool-down |
| Timetable | Planned sessions from **28 Dec 2026 to 21 Mar 2027**, only **3-4 gym days a week** | The whole schedule is typed data (`src/data/schedule.ts`) and checked by tests |
| Exams | **Never a workout on a CAT or FAT day** | The day resolver removes workouts on exam days, even ones you move there by hand |
| Term | **No gym on Tuesday or Thursday** during term | Moving a session to one of those days is refused with a clear reason |
| Busy weeks | Any gym day can become a **40-minute SHORT** workout | One tap on Today or in the calendar |
| Starting level | Beginner restarting, **no invented weights** | The app asks me to choose a weight that leaves reps in reserve, then remembers it |
| Effort | Phase 1: 4 reps in reserve. Phase 2: 2 in reserve, **never to failure** | Shown on every exercise; drives the progression rules |
| Food | Protein target **110-130 g**, labelled *approximate* | Checklist with honest ranges; lunch rice is never counted twice |
| Supplements | Creatine every day, whey only on gym days (or if food protein is low), **max 1 scoop** | Whey is offered only when the rule allows it |
| Tone | No weight-loss talk, no body-shaming, no fake stats | Calm, plain English across the whole app |
| Privacy | No login, no backend, no paid API | Everything stays on the device |

## How AI helped turn constraints into a plan

I designed this project with an AI coding assistant ([Claude Code](https://claude.com/claude-code)) acting as my engineering partner. The process looked like this:

1. **I wrote the brief.** My timetable, exam dates, starting strength, goal, gym time, food habits and the tone I wanted. Around 40 hard rules in plain English.
2. **We turned rules into data.** The schedule, phases, workouts, 74 exercises, food list and pull-up stages became typed TypeScript files. A rule like "no gym on CAT days" stopped being advice and became a function with a test.
3. **We made the rules decide things.** Instead of a static plan, the app works out each day from the data *plus what actually happened*: sessions I moved, missed or skipped, how each exercise felt, and whether I passed a pull-up stage.
4. **We verified it like real software.** 100 unit tests cover the schedule dates, phases, progression rules, pull-up stage rules and protein totals. An automatic checker inspects every exercise animation for broken poses. I also tested it in a real browser at phone and laptop sizes, including refreshing the page in the middle of a workout to make sure nothing is lost.
5. **I changed my mind, and the plan adapted.** For example, I moved the start date from 26 to 28 December. That became a one-line data change, and the tests confirmed everything else still lined up.

The result is an assistant that knows my plan better than I do, and every decision it makes can be traced back to a rule I chose.

## What makes it smart

Comeback has no server and no AI calls at runtime. The intelligence is **deterministic rules over my own data**, which makes it fast, private, offline and predictable.

### A calendar that understands my life
- Each day is resolved from the base plan plus my edits: **moved, missed, "no gym today", SHORT, CAT 2 / FAT / holiday dates I add later**.
- March sessions are marked **Provisional** until I confirm my exam dates.
- After 21 March, the app switches to a **"Plan finished"** summary of everything I built.

### Progressive overload that is careful on purpose
After each exercise I rate it **Easy, Good or Too hard**. Next time, the app suggests:

| What happened last time | Suggestion |
| --- | --- |
| Hit the top of the rep range and it felt Easy or Good | The **smallest weight jump** (set by my dumbbell steps) |
| Rated Too hard, or missed the lowest rep target | About **10% lighter**, or **one fewer set** |
| Anything in between | **Same weight, one more rep** |
| First session after CAT 1 exams | About **10% lighter** to ease back in |
| Very sore today | An **easy version**: one fewer set, lighter weight |

The flat dumbbell press follows its own path: 7.5-10 kg in Phase 1, about 12.5 kg from 4 January, and 15 kg only once 12.5 kg feels Easy or Good on every set.

### Phases that are earned, not dated
- **Phase 1, Ease in** (28 Dec - 3 Jan): finish every set with about 4 reps left.
- **Phase 2, Build** (from 4 Jan): about 2 reps left, never to failure.
- **Phase 3, Stronger** (from 8 Feb): offers **one extra set** on the first two weighted exercises, **but only if** I completed every planned session the week before and most exercises felt Easy or Good. Otherwise it keeps me on Phase 2 and says why.

### A pull-up path based on ability, not on a date
Five stages, practised in workouts A and C right after the warm-up:

1. Hang and shoulder-blade pulls
2. Foot-assisted pull-ups
3. Slow lowering
4. Top hold and light help
5. First pull-up (a chin-up counts as the first milestone)

The app checks each stage's pass test from the sets I log, and **moves me up only after I pass in two separate sessions**. It never promises a date; it says honestly that a first pull-up can take months. If the gym has no safe bar, it swaps in slow lat pulldowns or rows.

A **push-up path** works the same way: wall, high bench, low bench, knees, floor. I move down a level after 2 x 10 clean reps in two sessions.

### Food without obsession
- A simple checklist with no meal times. Only creatine and whey have a time (5:45 pm).
- Protein adds up as I tick items, labelled **approximate**.
- **Lunch rice is never counted twice** when I also tick the day's rice.
- A **different vegetable pair is suggested each day**.
- A water counter for 2.5-3 L.

### Data that is safe by design
- Every set is saved **the moment I tap Done**. Refreshing or closing the app mid-workout loses nothing; even the rest timer picks up where it was.
- Broken or partial data is repaired on load, and a broken copy is kept rather than deleted.
- **Export and import** a JSON backup at any time.

## Feature tour

> Screenshots use the built-in **demo mode** (`?demo` in the address), which fills the app with sample history in memory only. Demo data is never saved.

### Today: one screen, one decision
The day type, phase and workout, a big **Start workout** button, and the options that matter: easy version, switch to SHORT, no safe bar today, or skip the gym. In Phase 3 it offers the extra set when I have earned it.

<p>
  <img src="docs/screenshots/today.png" width="30%" alt="Gym day with workout preview and Phase 3 offer" />
  <img src="docs/screenshots/today-light.png" width="30%" alt="Light mode on a leg day" />
  <img src="docs/screenshots/exam-day.png" width="30%" alt="Exam day: study first, no gym" />
</p>

On exam days the app says **"Study first, no gym today"** and keeps the food and water checklist.

### Workout player: built for the gym floor
One exercise at a time, with a large animation, the target muscle, sets x reps, three form steps and the most common mistake. It shows **what I lifted last time** and suggests the next weight. Logging a set starts an **automatic rest timer** with Skip and +15 sec. It also has big 44 px+ buttons, a timer for holds, a swap button for every exercise, and a session clock with the 80-minute warning.

<p>
  <img src="docs/screenshots/player.png" width="30%" alt="Workout player mid-session" />
</p>

### Original animations for every exercise
Every one of the **74 exercises**, including swaps, warm-ups, posture drills and each pull-up stage, has its own **animated SVG**. They are drawn from one reusable, jointed figure with shaded limbs. Hands stay on the equipment, feet stay planted, and the target muscle glows in the accent colour. Each animation lowers in about 2 seconds, pauses, then lifts in 1 second, with slow-motion and pause controls. With reduced motion turned on, it shows the start and end poses side by side. You can also attach your own photo of the machine.

![Animation gallery](docs/screenshots/gallery.png)

### Calendar: colour and words
A month view where each day has a **colour and a text label** (A, B, Rest, CAT 1, Study, Done, Missed). Tap a day to see its workout, move it, mark it missed or no gym, or add CAT 2, FAT and holiday dates. Moves that break a rule are refused with the reason.

<p>
  <img src="docs/screenshots/calendar.png" width="30%" alt="January calendar with exam week" />
  <img src="docs/screenshots/pullup.png" width="30%" alt="Pull-up path stage card" />
  <img src="docs/screenshots/food.png" width="30%" alt="Food checklist and protein bar" />
</p>

### Progress: honest numbers
Weekly average body weight, sessions done vs planned each week, best lift per exercise, longest hang and the current pull-up stage. A check-in every two weeks records weight, push-ups in one go, how trousers fit and optional measurements.

<p>
  <img src="docs/screenshots/progress.png" width="30%" alt="Body weight and sessions charts" />
  <img src="docs/screenshots/progress-lifts.png" width="30%" alt="Best lifts per exercise" />
</p>

## Architecture

```mermaid
flowchart LR
  subgraph Data["src/data (typed plan)"]
    S[schedule.ts<br/>dates, phases, exams]
    W[workouts.ts<br/>E1 E2 A B C D SHORT]
    E[exercises.ts<br/>74 exercises]
    F[food.ts]
    P[pullup.ts]
  end
  subgraph Rules["src/lib (pure logic, unit tested)"]
    PL[plan.ts<br/>day resolver, move rules, Phase 3]
    PR[progression.ts<br/>next weight]
    PU[pullupRules.ts<br/>stage tests]
    PT[protein.ts]
    SE[session.ts<br/>build, log, finish]
  end
  subgraph UI["src/screens (React)"]
    T[Today] --- PY[Player] --- C[Calendar] --- PP[Pull-up] --- FD[Food] --- PG[Progress]
  end
  A[src/anim<br/>SVG rig + 73 animations]
  ST[(localStorage<br/>+ IndexedDB photos)]
  Data --> Rules --> UI
  A --> UI
  UI <--> ST
```

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 19 + TypeScript (strict) | Typed data makes the plan impossible to misspell |
| Styling | Tailwind CSS 4, light and dark themes | One strong accent colour, large numbers, mobile first |
| Build | Vite 8 | Fast builds, code-split screens |
| Offline | `vite-plugin-pwa` (Workbox) | Installs on the home screen and works with no signal in the gym |
| Storage | `localStorage` for state, IndexedDB for photos | No account, no server, nothing leaves the phone |
| Animation | Hand-written SVG skeleton with forward and inverse kinematics | Original artwork for every exercise, readable on a small screen |
| Tests | Vitest | 100 tests for rules and animations |

Dates always use the **device's local calendar**, never UTC, so a late-night session is never logged on the wrong day.

```
src/
  data/        typed plan: schedule, workouts, exercises, food, pull-up stages
  lib/         pure rules: plan, progression, pull-up, protein, session, storage, dates
  anim/        SVG figure rig, animation definitions, automatic pose checker
  screens/     Today, Player, Calendar, Pull-up, Food, Progress, Gallery
  components/  shared UI (buttons, steppers, sheets, food cards)
  test/        unit tests
scripts/       icon generator, README screenshot tool
```

## Quality and testing

- **100 unit tests** (`npm test`) for the schedule (including the key dates), phase boundaries, Phase 3 eligibility, every progression rule, all five pull-up stage tests, the two-session advance rule, push-up levels, protein totals and the no-double-counting rule, storage repair and backup import/export.
- **An animation checker** runs on all 73 animations. It flags hands that leave the equipment, feet or joints below the floor, and sudden jumps between frames.
- **A strict TypeScript build** with zero errors, and a production build on every release.
- **Browser-tested at 390 px and 1280 px**, including refreshing mid-workout and loading with the server switched off to confirm offline mode.

## Run it yourself

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # type check + production build
```

Useful extras:

- `?demo` shows the app with sample history (never saved). `?demo=player` opens a workout in progress.
- `?today=2027-01-04` previews any date in the plan.
- `#/gallery` shows every exercise animation.
- `node scripts/screenshots.ts '[...]'` regenerates the README screenshots with Chrome in iPhone emulation.

## Install on a phone

The app is hosted free on GitHub Pages over HTTPS: **https://kathir3520.github.io/comeback/**

- **iPhone:** open it in Safari, then tap Share, then Add to Home Screen.
- **Android:** open it in Chrome, then use the menu and choose Install app.

After the first open it works fully offline. To publish a new version, run `npm run build:pages` and push the `dist` folder to the `gh-pages` branch.

## Project timeline

Built in a short sprint over the 2026 winter break, from the first brief to a live, installable app:

| Step | What was delivered |
| --- | --- |
| Brief | Constraints, goals and tone written down as ~40 rules |
| Data model | Typed schedule, phases, 7 workouts, 74 exercises, food and pull-up stages |
| Core app | Today screen, workout player, instant saving |
| Animations and brand | Jointed SVG figure, 73 animations, original logo and icons |
| Planning screens | Calendar, pull-up path, food, progress, check-ins, backup |
| Shipping | Offline PWA, tests, browser checks, live on GitHub Pages |

## Roadmap

- Add my CAT 2 and FAT dates and confirm the March schedule
- Plan a second block after 21 March based on my logged progress
- Optional encrypted cloud backup, still with no account required

---

<div align="center">
Designed around my own goals and built with AI-assisted engineering. All artwork, animations and the logo are original.
</div>
