// Counted, because panels can be open on top of each other and the page has to
// stay still until the last one closes.
let locks = 0;

export function lockBodyScroll(): void {
  if (typeof document === "undefined") return;
  if (locks === 0) document.body.style.overflow = "hidden";
  locks += 1;
}

export function unlockBodyScroll(): void {
  if (typeof document === "undefined") return;
  if (locks === 0) return;
  locks -= 1;
  if (locks === 0) document.body.style.overflow = "";
}
