/** The exercises for the Qur'an by heart, in the order of the list. Each has its own page under /memorize. */
export const EXERCISES = ["revise", "joins", "pieces", "writing", "repeat", "test"] as const;
export type ExerciseId = (typeof EXERCISES)[number];
