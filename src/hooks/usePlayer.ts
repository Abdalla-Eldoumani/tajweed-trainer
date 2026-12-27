"use client";

import { create } from "zustand";
import type { PlayerMode, PlaybackStatus, ReciterId } from "@/lib/types";
import { DEFAULT_RECITER_ID } from "@/lib/reciters";
import { setPlayerResume } from "@/lib/storage";
import { buildRangeQueue, dedupeQueue, nextAfterEnded, repeatOneJustCompleted, type EndedSnapshot } from "@/lib/player-engine";

// Seconds between verses. Anything else is rounded to the nearest of these.
const INTER_VERSE_PRESETS = [0, 1, 2, 4] as const;

export interface QueueItem {
  surah: number;
  ayah: number;
}

interface PlayOpts {
  reciter?: ReciterId;
  speed?: number;
  surahName?: string | null;
  /** Only this stretch of the verse, once or `count` times. */
  part?: { startMs: number; endMs: number; count?: number } | null;
}

interface PlayerState {
  queue: QueueItem[];
  index: number;
  mode: PlayerMode;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  speed: number;
  /** The reciter somebody chose, and the one who's heard. They differ where the first has no good recording. */
  reciter: ReciterId;
  voice: ReciterId;
  surahName: string | null;
  // A string key, set when the current verse couldn't load.
  error: string | null;
  // PlayerHost loads the current verse when loadToken changes and seeks when seekToken does.
  // pendingOffset is where to start once the next file has loaded.
  loadToken: number;
  pendingOffset: number;
  seekToken: number;
  seekTarget: number;
  repeatOne: number;
  repeatsDone: number;
  // Counts finished repeat loops. repeatsDone is one short, since the last listen doesn't loop
  // back.
  repeatOneCompletions: number;
  repeatRange: { from: number; to: number; count: number } | null;
  rangeLoopsDone: number;
  sleepEndOfSurah: boolean;
  sleepDeadline: number | null;
  // Loops the whole queue, whatever is in it. repeatRange only works on a surah.
  loopSelection: boolean;
  interVersePause: number;
  // Loops a few words of the current verse. It ends in the middle of the file, so PlayerHost
  // watches the time instead of waiting for the end.
  subVerseLoop: { startMs: number; endMs: number; count: number } | null;
  subVerseLoopsDone: number;

  current: () => QueueItem | null;
  hasNext: () => boolean;
  hasPrev: () => boolean;

  playVerse: (surah: number, ayah: number, opts?: PlayOpts) => void;
  playSurah: (surah: number, fromAyah: number, ayahCount: number, opts?: PlayOpts) => void;
  playSet: (items: QueueItem[], opts?: PlayOpts) => void;
  playRange: (surah: number, from: number, to: number, opts?: PlayOpts) => void;
  setLoopSelection: (on: boolean) => void;
  setInterVersePause: (seconds: number) => void;
  // Nothing sensible to loop turns the loop off.
  setSubVerseLoop: (startMs: number, endMs: number, count: number) => void;
  clearSubVerseLoop: () => void;
  noteSubVerseLoopPass: () => void;
  toggle: () => void;
  pause: () => void;
  resume: () => void;
  next: () => void;
  prev: () => void;
  seek: (t: number) => void;
  setSpeed: (s: number) => void;
  setMode: (m: PlayerMode, ayahCount?: number) => void;
  setRepeatOne: (count: number) => void;
  setRepeatRange: (from: number, to: number, count: number) => void;
  clearRepeat: () => void;
  setSleepEndOfSurah: (on: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  stop: () => void;
  setError: (message: string | null) => void;

  onLoaded: (duration: number) => void;
  onTime: (currentTime: number, duration: number) => void;
  onEnded: () => void;
  persist: () => void;
}

function buildSurahQueue(surah: number, count: number): QueueItem[] {
  const q: QueueItem[] = [];
  for (let a = 1; a <= count; a++) q.push({ surah, ayah: a });
  return q;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  index: 0,
  mode: "single",
  status: "idle",
  currentTime: 0,
  duration: 0,
  speed: 1,
  reciter: DEFAULT_RECITER_ID,
  voice: DEFAULT_RECITER_ID,
  surahName: null,
  error: null,
  loadToken: 0,
  pendingOffset: 0,
  seekToken: 0,
  seekTarget: 0,
  repeatOne: 0,
  repeatsDone: 0,
  repeatOneCompletions: 0,
  repeatRange: null,
  rangeLoopsDone: 0,
  sleepEndOfSurah: false,
  sleepDeadline: null,
  loopSelection: false,
  interVersePause: 0,
  subVerseLoop: null,
  subVerseLoopsDone: 0,

  current: () => get().queue[get().index] ?? null,
  hasNext: () => get().index < get().queue.length - 1,
  hasPrev: () => get().index > 0,

  playVerse: (surah, ayah, opts = {}) =>
    set((s) => ({
      queue: [{ surah, ayah }],
      index: 0,
      mode: "single",
      status: "loading",
      reciter: opts.reciter ?? s.reciter,
      speed: opts.speed ?? s.speed,
      surahName: opts.surahName ?? null,
      currentTime: 0,
      duration: 0,
      pendingOffset: opts.part ? opts.part.startMs / 1000 : 0,
      repeatOne: 0,
      repeatsDone: 0,
      repeatRange: null,
      rangeLoopsDone: 0,
      loopSelection: false,
      subVerseLoop: opts.part ? { count: 1, ...opts.part } : null,
      subVerseLoopsDone: 0,
      error: null,
      loadToken: s.loadToken + 1,
    })),

  playSurah: (surah, fromAyah, ayahCount, opts = {}) =>
    set((s) => ({
      queue: buildSurahQueue(surah, ayahCount),
      index: Math.max(0, Math.min(fromAyah - 1, ayahCount - 1)),
      mode: "continuous",
      status: "loading",
      reciter: opts.reciter ?? s.reciter,
      speed: opts.speed ?? s.speed,
      surahName: opts.surahName ?? null,
      currentTime: 0,
      duration: 0,
      pendingOffset: 0,
      repeatOne: 0,
      repeatsDone: 0,
      repeatRange: null,
      rangeLoopsDone: 0,
      loopSelection: false,
      subVerseLoop: null,
      subVerseLoopsDone: 0,
      error: null,
      loadToken: s.loadToken + 1,
    })),

  playSet: (items, opts = {}) =>
    set((s) => {
      const queue = dedupeQueue(items);
      if (queue.length === 0) return {};
      return {
        queue,
        index: 0,
        mode: "continuous",
        status: "loading",
        reciter: opts.reciter ?? s.reciter,
        speed: opts.speed ?? s.speed,
        surahName: opts.surahName ?? null,
        currentTime: 0,
        duration: 0,
        pendingOffset: 0,
        repeatOne: 0,
        repeatsDone: 0,
        repeatRange: null,
        rangeLoopsDone: 0,
        subVerseLoop: null,
        subVerseLoopsDone: 0,
        error: null,
        loadToken: s.loadToken + 1,
      };
    }),

  playRange: (surah, from, to, opts = {}) =>
    set((s) => {
      const queue = buildRangeQueue(surah, from, to);
      if (queue.length === 0) return {};
      return {
        queue,
        index: 0,
        mode: "continuous",
        status: "loading",
        reciter: opts.reciter ?? s.reciter,
        speed: opts.speed ?? s.speed,
        surahName: opts.surahName ?? null,
        currentTime: 0,
        duration: 0,
        pendingOffset: 0,
        repeatOne: 0,
        repeatsDone: 0,
        repeatRange: null,
        rangeLoopsDone: 0,
        subVerseLoop: null,
        subVerseLoopsDone: 0,
        error: null,
        loadToken: s.loadToken + 1,
      };
    }),

  toggle: () => (get().status === "playing" ? get().pause() : get().resume()),

  pause: () => {
    set({ status: "paused" });
    get().persist();
  },
  resume: () => {
    const s = get();
    if (s.queue.length === 0) return;
    // After a stop or a failed load there is nothing in the player to go on with.
    if (s.status === "idle" || s.error) set({ status: "loading", error: null, loadToken: s.loadToken + 1 });
    else set({ status: "playing" });
  },

  // The words being looped belong to the verse that was open, so any move drops the loop.
  next: () =>
    set((s) =>
      s.index < s.queue.length - 1
        ? { index: s.index + 1, status: "loading", currentTime: 0, duration: 0, pendingOffset: 0, repeatsDone: 0, subVerseLoop: null, subVerseLoopsDone: 0, error: null, loadToken: s.loadToken + 1 }
        : {},
    ),
  prev: () =>
    set((s) =>
      s.index > 0
        ? { index: s.index - 1, status: "loading", currentTime: 0, duration: 0, pendingOffset: 0, repeatsDone: 0, subVerseLoop: null, subVerseLoopsDone: 0, error: null, loadToken: s.loadToken + 1 }
        : { seekTarget: 0, seekToken: s.seekToken + 1, currentTime: 0 },
    ),

  seek: (t) => set((s) => ({ seekTarget: t, seekToken: s.seekToken + 1, currentTime: t })),
  setSpeed: (speed) => set({ speed }),

  setMode: (mode, ayahCount) =>
    set((s) => {
      if (mode === s.mode) return {};
      const cur = s.queue[s.index];
      if (mode === "continuous") {
        if (!cur || !ayahCount) return { mode };
        return { mode, queue: buildSurahQueue(cur.surah, ayahCount), index: cur.ayah - 1 };
      }
      return { mode, queue: cur ? [cur] : [], index: 0 };
    }),

  setRepeatOne: (count) =>
    set({ repeatOne: Math.max(0, Math.floor(count) || 0), repeatsDone: 0, repeatRange: null, subVerseLoop: null, subVerseLoopsDone: 0 }),
  setRepeatRange: (from, to, count) =>
    set((s) => {
      const f = Math.floor(from);
      const tt = Math.floor(to);
      const c = Math.floor(count);
      if (!(f >= 1 && tt >= f && c >= 1) || s.queue.length === 0) {
        return { repeatRange: null, rangeLoopsDone: 0, subVerseLoop: null, subVerseLoopsDone: 0 };
      }
      // The queue is the whole surah here, so verse f sits at index f - 1.
      const startIndex = Math.min(Math.max(0, f - 1), s.queue.length - 1);
      return {
        repeatRange: { from: f, to: tt, count: c },
        rangeLoopsDone: 0,
        repeatsDone: 0,
        repeatOne: 0,
        subVerseLoop: null,
        subVerseLoopsDone: 0,
        mode: "continuous",
        index: startIndex,
        status: "loading",
        currentTime: 0,
        duration: 0,
        pendingOffset: 0,
        loadToken: s.loadToken + 1,
      };
    }),
  clearRepeat: () => set({ repeatOne: 0, repeatsDone: 0, repeatRange: null, rangeLoopsDone: 0 }),
  setLoopSelection: (on) =>
    set(on ? { loopSelection: true, repeatRange: null, rangeLoopsDone: 0, subVerseLoop: null, subVerseLoopsDone: 0 } : { loopSelection: false }),
  setInterVersePause: (seconds) =>
    set({
      interVersePause: INTER_VERSE_PRESETS.includes(seconds as (typeof INTER_VERSE_PRESETS)[number])
        ? seconds
        : INTER_VERSE_PRESETS.reduce((best, p) => (Math.abs(p - seconds) < Math.abs(best - seconds) ? p : best), 0),
    }),
  setSubVerseLoop: (startMs, endMs, count) =>
    set((s) => {
      const c = Math.floor(count);
      if (!(endMs > startMs && c >= 1) || s.queue.length === 0) {
        return { subVerseLoop: null, subVerseLoopsDone: 0 };
      }
      return {
        subVerseLoop: { startMs, endMs, count: c },
        subVerseLoopsDone: 0,
        repeatOne: 0,
        repeatsDone: 0,
        repeatRange: null,
        rangeLoopsDone: 0,
        loopSelection: false,
        status: "playing",
        seekTarget: startMs / 1000,
        seekToken: s.seekToken + 1,
        currentTime: startMs / 1000,
        error: null,
      };
    }),
  clearSubVerseLoop: () => set({ subVerseLoop: null, subVerseLoopsDone: 0 }),
  noteSubVerseLoopPass: () => set((s) => ({ subVerseLoopsDone: s.subVerseLoopsDone + 1 })),
  setSleepEndOfSurah: (on) => set(on ? { sleepEndOfSurah: true, sleepDeadline: null } : { sleepEndOfSurah: false }),
  setSleepTimer: (minutes) =>
    set(
      typeof minutes === "number" && minutes > 0
        ? { sleepDeadline: Date.now() + minutes * 60000, sleepEndOfSurah: false }
        : { sleepDeadline: null },
    ),

  stop: () => {
    set({ status: "idle", currentTime: 0, sleepDeadline: null, error: null, subVerseLoop: null, subVerseLoopsDone: 0 });
    get().persist();
  },

  setError: (message) => set({ error: message }),

  onLoaded: (duration) => set({ duration }),
  onTime: (currentTime, duration) => set((s) => ({ currentTime, duration: duration || s.duration })),
  onEnded: () => {
    const s = get();
    const cur = s.queue[s.index];
    const snapshot: EndedSnapshot = {
      repeatOne: s.repeatOne,
      repeatsDone: s.repeatsDone,
      repeatRange: s.repeatRange,
      rangeLoopsDone: s.rangeLoopsDone,
      loopSelection: s.loopSelection,
      mode: s.mode,
      index: s.index,
      queueLength: s.queue.length,
      currentAyah: cur ? cur.ayah : 0,
      sleepEndOfSurah: s.sleepEndOfSurah,
    };
    const decision = nextAfterEnded(snapshot);

    switch (decision.kind) {
      case "repeat-one":
        return set({
          repeatsDone: s.repeatsDone + 1,
          status: "loading",
          currentTime: 0,
          duration: 0,
          pendingOffset: 0,
          loadToken: s.loadToken + 1,
        });
      case "advance":
        return set({
          repeatsDone: 0,
          index: decision.index,
          status: "loading",
          currentTime: 0,
          duration: 0,
          pendingOffset: 0,
          loadToken: s.loadToken + 1,
        });
      case "loop-range":
        return set({
          repeatsDone: 0,
          rangeLoopsDone: s.rangeLoopsDone + 1,
          index: decision.index,
          status: "loading",
          currentTime: 0,
          duration: 0,
          pendingOffset: 0,
          loadToken: s.loadToken + 1,
        });
      case "loop-selection":
        return set({
          repeatsDone: 0,
          index: decision.index,
          status: "loading",
          currentTime: 0,
          duration: 0,
          pendingOffset: 0,
          loadToken: s.loadToken + 1,
        });
      case "stop":
        if (s.repeatRange) {
          set({ repeatsDone: 0, rangeLoopsDone: 0, repeatRange: null, status: decision.status, currentTime: 0 });
        } else {
          set({
            repeatsDone: 0,
            status: decision.status,
            currentTime: 0,
            repeatOneCompletions: s.repeatOneCompletions + (repeatOneJustCompleted(snapshot, decision) ? 1 : 0),
          });
        }
        get().persist();
        return;
    }
  },

  persist: () => {
    const s = get();
    const cur = s.queue[s.index];
    if (!cur) {
      setPlayerResume(null);
      return;
    }
    setPlayerResume({ surah: cur.surah, ayah: cur.ayah, mode: s.mode, offset: s.currentTime, reciter: s.reciter });
  },
}));
