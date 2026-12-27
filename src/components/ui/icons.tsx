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

export const CloseIcon = () => (
  <svg {...box}>
    <path d="M2.6 1 8 6.4 13.4 1 15 2.6 9.6 8l5.4 5.4-1.6 1.6L8 9.6 2.6 15 1 13.4 6.4 8 1 2.6z" />
  </svg>
);

/** Points the way the text runs. */
export const NextIcon = () => (
  <svg {...box} className="shrink-0 rtl:-scale-x-100">
    <path d="M4.6 1 11.6 8l-7 7-1.7-1.7L8.2 8 2.9 2.7z" transform="translate(1.2)" />
  </svg>
);

export const BackIcon = () => (
  <svg {...box} className="shrink-0 -scale-x-100 rtl:scale-x-100">
    <path d="M4.6 1 11.6 8l-7 7-1.7-1.7L8.2 8 2.9 2.7z" transform="translate(1.2)" />
  </svg>
);

/** The verse before and the verse after. A recitation runs one way in every language, so these don't turn round. */
export const FormerIcon = () => (
  <svg {...box}>
    <path d="M2 1.5h2.4v13H2zM14.5 1.5v13L5.4 8z" />
  </svg>
);

export const LatterIcon = () => (
  <svg {...box}>
    <path d="M11.6 1.5H14v13h-2.4zM1.5 1.5v13L10.6 8z" />
  </svg>
);
