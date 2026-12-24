export type CategoryId = 'lower' | 'chest' | 'back' | 'core';
export type SectionName = 'Warm-up' | 'Main workout' | 'Cool-down';
export interface Section { name: SectionName; exercises: string[] }
export interface Workout { id: CategoryId; name: string; color: string; icon: 'walk' | 'barbell' | 'body' | 'flame'; sections: Section[] }

// Phase 1 defaults; Phase 2 moves timing into each exercise's metadata.
const WORK = 40, REST = 20;
export const sectionSeconds = (s: Section) => s.exercises.length * (WORK + REST);
export const count = (w: Workout) => w.sections.reduce((n, s) => n + s.exercises.length, 0);
export const minutes = (sec: number) => Math.round(sec / 60);
export const totalMinutes = (w: Workout) => minutes(w.sections.reduce((n, s) => n + sectionSeconds(s), 0));
export const needsDumbbell = (n: string) => /Dumbbell|Hammer Curl|Reverse Flys|Triceps Kickbacks/.test(n);

const make = (id: CategoryId, name: string, color: string, icon: Workout['icon'], warm: string, main: string, cool: string): Workout => ({
  id, name, color, icon,
  sections: ([['Warm-up', warm], ['Main workout', main], ['Cool-down', cool]] as const).map(([n, l]) => ({ name: n, exercises: l.split(',') })),
});

export const workouts: Workout[] = [
  make('lower', 'Lower body', '#3DDCC4', 'walk',
    'Jumping Jacks,Standing Knee To Chest,Hip Hinge,Side Leg Circles',
    'Squats,Lunges,Sumo Squat,Split Squat,Plie Squats,Squat Kicks,Wall Sit,Reverse Flutter Kicks,Fire Hydrant,Butt Bridge,Donkey Kicks,Frog Pump,Glute Kickback,Calf Raise With Splayed Foot,Single Leg Calf Hop',
    'Left Quad Stretch With Wall,Knee To Chest Stretch,Calf Stretch,Glute Stretch,Lying Butterfly Stretch'),
  make('chest', 'Chest and arms', '#FF7A90', 'barbell',
    'Jumping Jacks,Arm Circles Clockwise,Arm Circles Counterclockwise,Skipping Without Rope',
    'Knee Push-Ups,Push-Ups,Wide Arm Push-Ups,Staggered Push-Ups,Hindu Push-Ups,Decline Push-Ups,Military Push-Ups,Push-Up And Rotation,Floor Tricep Dips,Alternating Hooks,Self-Resisted Biceps Curl,Arm Scissors,Burpees',
    'Shoulder Stretch,Chest Stretch,Cobra Stretch,Triceps Stretch,Standing Biceps Stretch'),
  make('back', 'Back, shoulders and forearms', '#FFC15E', 'body',
    'Jumping Jacks,Arm Raises,Wrists And Ankles Stretch,Cat Cow Pose',
    'Incline Push-Ups,Hover Push-Up,Rhomboid Pulls,Floor Tricep Dips,Hip Hinge,Swimmer,Superman,Back Arches,Dumbbell Side Lateral Raise,Dumbbell Upright Row,Alternate Hammer Curl,Reverse Flys,Triceps Kickbacks,Dumbbell Kickbacks,Dumbbell Triceps Extension',
    "Side Lying Floor Stretch,Triceps Stretch,Child's Pose"),
  make('core', 'Abs and core', '#B48CFF', 'flame',
    'Jumping Jacks,Heel Touch',
    'Abdominal Crunches,Crossover Crunch,Bicycle Crunches,Leg Raises,V-Up,Mountain Climber,Butt Bridges,Side Bridges,Plank,Side Plank,Push-Up And Rotation',
    'Cobra Stretch,Spine Lumbar Twist Stretch'),
];
