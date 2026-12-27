"use client";

import dynamic from "next/dynamic";
import { Blank } from "@/components/layout/Blank";
import type { ExerciseId } from "@/lib/exercises";

// What somebody knows is in their browser, so there's nothing for the server to draw.
const EXERCISE = {
  revise: dynamic(() => import("./Revise").then((m) => m.Revise), { ssr: false, loading: Blank }),
  joins: dynamic(() => import("./Joins").then((m) => m.Joins), { ssr: false, loading: Blank }),
  pieces: dynamic(() => import("./Pieces").then((m) => m.Pieces), { ssr: false, loading: Blank }),
  writing: dynamic(() => import("./Writing").then((m) => m.Writing), { ssr: false, loading: Blank }),
  repeat: dynamic(() => import("./Repeat").then((m) => m.Repeat), { ssr: false, loading: Blank }),
  test: dynamic(() => import("./Test").then((m) => m.Test), { ssr: false, loading: Blank }),
} satisfies Record<ExerciseId, unknown>;

export function ExercisePage({ id }: { id: ExerciseId }) {
  const Own = EXERCISE[id];
  return <Own />;
}
