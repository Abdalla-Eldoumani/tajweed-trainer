import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nine lessons in tajweed | Tajweed Trainer",
  description: "The rules of reciting the Qur'an in nine lessons. Each one is shown in words from the mushaf, and you can hear every word.",
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
