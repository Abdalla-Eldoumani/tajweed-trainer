import type { Metadata } from "next";
import { PracticeHub } from "@/components/practice/PracticeHub";
import { getAvailableModules } from "@/lib/question-pool";

export const metadata: Metadata = {
  title: "Practice | Tajweed Trainer",
  description: "Ten questions at a time on the rules of tajweed, each one on words from the Qur'an.",
};

// Counted here, on the server, so the page doesn't have to send every question.
export default function PracticePage() {
  const lessons = getAvailableModules();
  return <PracticeHub counts={Object.fromEntries(lessons.map(({ id, count }) => [id, count]))} total={lessons.reduce((sum, { count }) => sum + count, 0)} />;
}
