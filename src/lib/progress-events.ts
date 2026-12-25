// The browser's "storage" event only reaches other tabs, so every write in storage.ts is announced here
// for the components on this page.

type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeProgressChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let scheduled = false;

// A write can happen while React is rendering, and it warns if a listener updates right then.
export function emitProgressChanged(): void {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    for (const listener of listeners) listener();
  });
}

let saveFailed = false;

export function hasSaveFailed(): boolean {
  return saveFailed;
}

export function setSaveFailed(failed: boolean): void {
  saveFailed = failed;
  emitProgressChanged();
}
