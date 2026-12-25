import { PracticeHub } from "@/components/practice/PracticeHub";
import { getAvailableModules } from "@/lib/question-pool";

// Counted here, on the server, so the page doesn't have to send every question.
export default function PracticePage() {
  const counts: Record<string, number> = {};
  let totalQuestions = 0;
  for (const m of getAvailableModules()) {
    counts[m.id] = m.count;
    totalQuestions += m.count;
  }
  return <PracticeHub counts={counts} totalQuestions={totalQuestions} />;
}
