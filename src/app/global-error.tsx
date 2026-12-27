"use client";

import { useEffect } from "react";

// Shown when the root layout itself throws, so there is no stylesheet, no font and no language yet.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" style={{ colorScheme: "light dark" }}>
      <body style={{ maxWidth: "38rem", margin: "15vh auto", padding: "0 1.25rem", font: "1.25rem/1.5 Georgia, serif", background: "Canvas", color: "CanvasText" }}>
        <title>Something went wrong | Tajweed Trainer</title>
        <h1 style={{ margin: "0 0 0.75rem", fontSize: "2.25rem", lineHeight: 1.15 }}>Something went wrong</h1>
        <p style={{ margin: "0 0 1.5rem" }}>What you&apos;ve saved on this device is still there.</p>
        <button
          type="button"
          onClick={() => retry()}
          style={{ minHeight: "2.75rem", padding: "0 1rem", border: 0, borderRadius: 3, background: "CanvasText", color: "Canvas", font: "inherit", cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
