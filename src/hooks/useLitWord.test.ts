import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { WordSegment } from "@/lib/audio-api";
import { useLitWord } from "./useLitWord";
import { usePlayer } from "./usePlayer";

// Four words of a second each, after half a second of silence.
const TIMES: WordSegment[] = [0, 1, 2, 3].map((n) => [n, n + 1, 500 + n * 1000, 1400 + n * 1000]);
vi.mock("@/lib/audio-api", () => ({ fetchSegments: async () => TIMES }));

const at = (seconds: number, status = "playing") => act(() => usePlayer.setState({ status, currentTime: seconds } as never));
const follow = async (words: number, held = false) => {
  const { result } = renderHook(() => useLitWord(1, 2, words, held));
  await act(async () => {});
  return () => result.current;
};

describe("useLitWord", () => {
  beforeEach(() => usePlayer.setState({ queue: [{ surah: 1, ayah: 2 }], index: 0, status: "playing", currentTime: 0 }));

  it("lights the word being recited, until the next one starts", async () => {
    const lit = await follow(4);
    expect(lit()).toBeNull();
    at(0.6);
    await waitFor(() => expect(lit()).toBe(0));
    at(1.45);
    expect(lit()).toBe(0);
    at(2.6);
    expect(lit()).toBe(2);
  });

  it("lights nothing when the timings are for another number of words", async () => {
    const lit = await follow(5);
    at(2.6);
    expect(lit()).toBeNull();
  });

  it("lights nothing in a verse that isn't playing", async () => {
    const lit = await follow(4);
    at(2.6);
    act(() => usePlayer.setState({ queue: [{ surah: 1, ayah: 3 }] }));
    expect(lit()).toBeNull();
  });

  it("keeps the word through a pause when it's asked to", async () => {
    const [held, plain] = [await follow(4, true), await follow(4)];
    at(2.6);
    at(2.6, "paused");
    expect(held()).toBe(2);
    expect(plain()).toBeNull();
  });
});
