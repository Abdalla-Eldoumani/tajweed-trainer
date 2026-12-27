import type { Metadata } from "next";
import { ByHeart } from "@/components/memorize/ByHeart";

export const metadata: Metadata = {
  title: "By heart | Tajweed Trainer",
  description: "Keep the Qur'an you know by heart: which verses to go over today, exercises for learning more, and all the pages with what you know on them.",
};

export default function Page() {
  return <ByHeart />;
}
