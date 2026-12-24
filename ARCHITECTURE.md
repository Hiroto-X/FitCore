# FitCore plan
- Expo + Expo Router + TypeScript. No backend.
- app/ screens, src/ data, theme, UI, later engine and storage.
- Data: Exercise, Workout > Section > WorkoutExercise, Session (stores a snapshot), Settings.
- Storage (Phase 3-4): SQLite for sessions, AsyncStorage for settings.
- Engine (Phase 3): pure reducer; timers use an end timestamp; pause stores the remaining time.
- Animations (Phase 2): one component, asset map by exercise id, labelled placeholder if missing.
- Phases: 1 shell, 2 library, 3 engine, 4 progress, 5 polish. Cloud and social are out.
