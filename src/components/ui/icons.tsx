// Few and solid, so they weigh the same as the words beside them.

const box = { width: "0.8em", height: "0.8em", viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": true, className: "shrink-0" } as const;

export const PlayIcon = () => (
  <svg {...box}>
    <path d="M3 1.2v13.6L14.6 8z" />
  </svg>
);

export const PauseIcon = () => (
  <svg {...box}>
    <path d="M2.5 1.5h4v13h-4zM9.5 1.5h4v13h-4z" />
  </svg>
);
