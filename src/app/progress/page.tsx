import type { Metadata } from "next";
import { Progress } from "@/components/progress/Progress";

export const metadata: Metadata = {
  title: "Progress | Tajweed Trainer",
  description: "The lessons you've finished, your last quizzes, the page you're on, and a plan for reading the whole mushaf.",
};

export default function Page() {
  return <Progress />;
}
