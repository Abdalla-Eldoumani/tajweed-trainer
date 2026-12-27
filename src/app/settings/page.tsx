import type { Metadata } from "next";
import { Settings } from "@/components/settings/Settings";

export const metadata: Metadata = {
  title: "Settings | Tajweed Trainer",
  description: "The paper and the inks, the reciter, the translation, a copy of your progress, and where the text comes from.",
};

export default function Page() {
  return <Settings />;
}
