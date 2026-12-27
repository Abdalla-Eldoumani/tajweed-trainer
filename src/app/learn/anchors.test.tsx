import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SettingsProvider } from "@/hooks/useSettings";
import { INK_LESSONS, RULES } from "@/lib/rules";
import learningPath from "@/data/content/learning-path.json";
import type { Question } from "@/lib/types";

const pages = import.meta.glob<{ default: ComponentType }>("./*/page.tsx", { eager: true });
const questions = Object.values(
  import.meta.glob<{ questions: Question[] }>("../../data/questions/*.ts", { eager: true }),
).flatMap((file) => file.questions);

const links = [
  ...questions.map(({ moduleId, explanation }) => `/learn/${moduleId}#${explanation.lessonAnchor}`),
  ...RULES.flatMap(({ lesson }) => (lesson?.includes("#") ? [lesson] : [])),
  ...Object.values(INK_LESSONS).filter((link) => link.includes("#")),
];

describe("links into the lessons", () => {
  it.each(learningPath.modules.map(({ id }) => id))("land on a place in %s", (lesson) => {
    const Page = pages[`./${lesson}/page.tsx`].default;
    const { container } = render(
      <SettingsProvider>
        <Page />
      </SettingsProvider>,
    );
    const places = new Set([...container.querySelectorAll("[id]")].map(({ id }) => id));
    const wanted = links.filter((link) => link.startsWith(`/learn/${lesson}#`)).map((link) => link.split("#")[1]);
    expect(wanted.length).toBeGreaterThan(0);
    expect([...new Set(wanted)].filter((id) => !places.has(id))).toEqual([]);
  });
});
