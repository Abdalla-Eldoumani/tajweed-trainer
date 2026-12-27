import type { Metadata } from "next";
import { QuizPage } from "@/components/practice/QuizPage";

export const metadata: Metadata = {
  title: "Questions to go over today | Tajweed Trainer",
  description: "Questions you've answered before. The ones you missed come back the next day.",
};

export default function ReviewPracticePage() {
  return <QuizPage of="review" />;
}
