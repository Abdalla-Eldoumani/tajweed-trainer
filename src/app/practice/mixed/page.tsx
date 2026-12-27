import type { Metadata } from "next";
import { QuizPage } from "@/components/practice/QuizPage";

export const metadata: Metadata = {
  title: "All nine lessons mixed | Tajweed Trainer",
  description: "Ten questions from all nine lessons, each one on words from the Qur'an.",
};

export default function MixedPracticePage() {
  return <QuizPage of="mixed" />;
}
