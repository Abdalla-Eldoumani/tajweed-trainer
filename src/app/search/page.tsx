import type { Metadata } from "next";
import { Search } from "@/components/search/Search";

export const metadata: Metadata = {
  title: "Search | Tajweed Trainer",
  description: "Find a surah, a rule of tajweed, a verse by its number, or words from the Qur'an.",
};

export default function Page() {
  return <Search />;
}
