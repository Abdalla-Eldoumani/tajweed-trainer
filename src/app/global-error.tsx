"use client";

import { useEffect } from "react";

// Shown when the root layout itself throws, so there is no stylesheet, no font and no language yet.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          textAlign: "center",
          background: "#FFFFFF",
          color: "#14181F",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem" }}>Something went wrong</h1>
        <p style={{ color: "#545D69", maxWidth: "24rem", margin: "0 0 1.5rem" }}>
          The page ran into a problem. Please try again.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            minHeight: "2.75rem",
            padding: "0 1rem",
            borderRadius: "0.5rem",
            border: "none",
            background: "#1E4279",
            color: "#FFFFFF",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
