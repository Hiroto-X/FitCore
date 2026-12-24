# FitCore plan
- Expo + Expo Router + TypeScript (strict). No backend. No unnecessary dependencies.
- app/ screens, src/ data, theme, UI, engine, manual, and storage.
- Data: Exercise, Workout > Section > WorkoutExercise, Session (stores a snapshot of the workout and settings used), Settings, optional private Measurements.
- Storage (Phase 4): versioned AsyncStorage schema (`schemaVersion: 1`) behind one storage module (`src/storage/`). No SQLite. Corrupt/old saved data never crashes the app or gets silently overwritten.
- Engine (Phase 3A/3B): pure reducer (`src/engine/`); timers use an end timestamp; pause stores the remaining time.
- Manual Mode (Phase 3C): pure reducer (`src/manual/`) with per-session edits, library additions, optional timers, and unified single-active-session resume.
- Animations (Phase 2): one component (`ExerciseAnimation`), asset map by exercise id (RepDB matched poses), labelled placeholder if missing.
- Muscle map: `MuscleMap` powered by `react-native-body-highlighter`.
- Phases: 1 shell, 2 library, 3 engine/guided/manual, 4 history/progress/settings (AsyncStorage), 5 polish. Cloud, social, calories, and BMI are out. Streaks are in (History calendar).
