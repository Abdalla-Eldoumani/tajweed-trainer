import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tajweed Trainer",
    short_name: "Tajweed",
    description:
      "Learn the rules of reciting the Qur'an, in English and Arabic: nine lessons with quizzes, and all 604 pages of the mushaf with the tajweed rules in colour.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    lang: "en",
    dir: "ltr",
    categories: ["education", "books", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
