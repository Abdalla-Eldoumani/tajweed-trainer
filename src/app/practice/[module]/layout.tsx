import type { Metadata } from "next";
import { MODULES } from "@/components/layout/nav-data";

export const metadata: Metadata = {
  title: "Module Practice | Tajweed Trainer",
  description: "Practice questions filtered to a single tajweed module.",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return MODULES.map(({ id }) => ({ module: id }));
}

export default function ModulePracticeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
