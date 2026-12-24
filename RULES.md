# FitCore Rules

Follow these rules in every task:

- Expo + TypeScript strict. No backend. No unnecessary dependencies.
- Install packages only with `npx expo install`. Never use `--force` or `--legacy-peer-deps`.
- Logic stays out of UI components. No fake buttons or fake stats.
- After each task run `npx tsc --noEmit`, fix errors, then git commit.
- Say honestly what is unfinished or untested.
- Workout streaks are allowed (this replaces the earlier "no streaks" rule). Compute them from saved sessions by local date.
