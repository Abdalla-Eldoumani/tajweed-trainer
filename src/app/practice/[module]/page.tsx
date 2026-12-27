import type { Metadata } from "next";
import { QuizPage } from "@/components/practice/QuizPage";
import learningPath from "@/data/content/learning-path.json";

interface ModulePracticeProps {
  params: Promise<{ module: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => learningPath.modules.map(({ id }) => ({ module: id }));

export async function generateMetadata({ params }: ModulePracticeProps): Promise<Metadata> {
  const { module } = await params;
  const name = learningPath.modules.find(({ id }) => id === module)?.title_en;
  return { title: `${name} questions | Tajweed Trainer`, description: `Ten questions on ${name}, each one on words from the Qur'an.` };
}

export default async function ModulePracticePage({ params }: ModulePracticeProps) {
  return <QuizPage of={(await params).module} />;
}
