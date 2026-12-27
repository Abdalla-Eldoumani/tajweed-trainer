import type { Metadata } from "next";
import { ExercisePage } from "@/components/memorize/ExercisePage";
import { EXERCISES, type ExerciseId } from "@/lib/exercises";

interface ExerciseProps {
  params: Promise<{ exercise: string }>;
}

const NAMES: Record<ExerciseId, string> = {
  revise: "Go over what's due",
  joins: "Join verses",
  pieces: "A verse in pieces",
  writing: "Write it out",
  repeat: "Repeat it",
  test: "Test yourself",
};

export const dynamicParams = false;
export const generateStaticParams = () => EXERCISES.map((exercise) => ({ exercise }));

export async function generateMetadata({ params }: ExerciseProps): Promise<Metadata> {
  const name = NAMES[(await params).exercise as ExerciseId];
  return { title: `${name} | Tajweed Trainer`, description: `${name}: an exercise for the verses of the Qur'an that you know by heart.` };
}

export default async function Page({ params }: ExerciseProps) {
  return <ExercisePage id={(await params).exercise as ExerciseId} />;
}
