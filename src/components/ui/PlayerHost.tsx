"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { fetchAudioUrl } from "@/lib/audio-api";
import { subVerseLoopDecision } from "@/lib/follow-along";

// The one <audio> element. iOS only lets the element that was tapped keep playing, so every verse
// goes through this one.
export function PlayerHost() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadSeq = useRef(0);
  // The pause between two verses, or between two passes of a word loop.
  const gapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set when a loop reaches its end, until the seek back lands. Time updates keep coming in
  // between and would count the pass twice.
  const subVerseSeeking = useRef(false);
  // True for a verse the player reached by itself, false for one somebody picked.
  const reached = useRef(false);
  const moveOn = useCallback(() => {
    const before = usePlayer.getState().loadToken;
    usePlayer.getState().onEnded();
    reached.current = usePlayer.getState().loadToken !== before;
    return reached.current;
  }, []);

  const loadToken = usePlayer((s) => s.loadToken);
  const seekToken = usePlayer((s) => s.seekToken);
  const status = usePlayer((s) => s.status);
  const speed = usePlayer((s) => s.speed);
  const { settings } = useSettings();
  const surahName = usePlayer((s) => s.surahName);
  const index = usePlayer((s) => s.index);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    const get = usePlayer.getState;
    const clearGap = () => {
      if (gapTimer.current !== null) {
        clearTimeout(gapTimer.current);
        gapTimer.current = null;
      }
    };
    // Time updates come four times a second, which is long enough to hear the start of the word after.
    let cut: ReturnType<typeof setTimeout> | undefined;
    const onTime = () => {
      clearTimeout(cut);
      get().onTime(audio.currentTime, audio.duration || 0);
      // The element only says when the file ends, so a loop over a few words is watched here.
      const st = get();
      const loop = st.subVerseLoop;
      if (!loop || st.status !== "playing") return;
      if (subVerseSeeking.current) {
        if (audio.currentTime * 1000 < loop.endMs) subVerseSeeking.current = false;
        return;
      }
      const decision = subVerseLoopDecision(
        { ...loop, done: st.subVerseLoopsDone },
        audio.currentTime * 1000,
      );
      if (decision.kind === "playing") {
        const left = (loop.endMs - audio.currentTime * 1000) / audio.playbackRate;
        if (left < 300) cut = setTimeout(onTime, left);
        return;
      }
      if (decision.kind === "loop") {
        // More passes to go. Wait out the pause first, if there is one.
        subVerseSeeking.current = true;
        get().noteSubVerseLoopPass();
        const seekBack = () => get().seek(decision.seekMs / 1000);
        if (st.interVersePause > 0) {
          audio.pause();
          gapTimer.current = setTimeout(() => {
            gapTimer.current = null;
            // A pause or stop during the wait wins.
            const now = usePlayer.getState();
            if (now.status !== "playing" || !now.subVerseLoop) return;
            seekBack();
            if (audio.paused) audio.play().catch(() => usePlayer.setState({ status: "paused" }));
          }, st.interVersePause * 1000);
        } else {
          seekBack();
        }
        return;
      }
      subVerseSeeking.current = false;
      clearGap();
      get().clearSubVerseLoop();
      get().pause();
    };
    audio.ontimeupdate = onTime;
    audio.onloadedmetadata = () => {
      const { pendingOffset } = get();
      if (pendingOffset > 0 && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(pendingOffset, audio.duration);
      }
      get().onLoaded(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onended = () => {
      clearGap();
      // The loop's last word can be the last thing in the file.
      if (get().subVerseLoop) {
        subVerseSeeking.current = false;
        get().clearSubVerseLoop();
        get().pause();
        return;
      }
      // Only a real move to the next verse waits for the pause.
      const st = get();
      const willAdvance = st.status === "playing" && (st.repeatOne <= 0 || st.repeatsDone + 1 >= st.repeatOne);
      if (st.interVersePause > 0 && willAdvance) {
        gapTimer.current = setTimeout(() => {
          gapTimer.current = null;
          // A pause or stop during the wait wins.
          if (usePlayer.getState().status !== "playing") return;
          moveOn();
        }, st.interVersePause * 1000);
        return;
      }
      moveOn();
    };
    // The file didn't load or won't play.
    audio.onerror = () => {
      if (!audio.currentSrc && !audio.src) return;
      const st = get();
      st.pause();
      st.setError("audio.failed");
    };
    // A saved position isn't loaded here. Pressing play on another surah would start the old
    // verse.
    return () => {
      clearGap();
      clearTimeout(cut);
      audio.pause();
      audio.removeAttribute("src");
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onended = null;
      audio.onerror = null;
      audioRef.current = null;
    };
  }, [moveOn]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || loadToken === 0) return;
    const seq = ++loadSeq.current;
    const s = usePlayer.getState();
    const cur = s.current();
    if (!cur) return;
    const passing = reached.current;
    reached.current = false;
    // The player may have been closed, or sent to another verse, during the lookup.
    const stale = () => seq !== loadSeq.current || !audioRef.current || usePlayer.getState().status === "idle";
    const fail = (error: string) => {
      // Or pressing play would bring back the verse before this one.
      audio.removeAttribute("src");
      usePlayer.setState({ status: "paused", error });
    };
    fetchAudioUrl(cur.surah, cur.ayah, s.reciter)
      .then((url) => {
        if (stale()) return;
        if (!url) {
          // Pass over it on the way through a surah. Somebody who picked the verse is told.
          if (!(passing && moveOn())) fail("audio.unavailable");
          return;
        }
        const now = usePlayer.getState();
        audio.src = url;
        audio.load();
        if (now.status === "loading" || now.status === "playing") {
          audio
            .play()
            .then(() => {
              if (seq !== loadSeq.current) return;
              if (usePlayer.getState().status === "idle") return;
              usePlayer.setState({ status: "playing" });
            })
            .catch(() => {
              // The browser refused to play without a tap.
              if (seq !== loadSeq.current) return;
              if (usePlayer.getState().status === "idle") return;
              usePlayer.setState({ status: "paused" });
            });
        }
        // Look up the next verse early so the gap stays short.
        const s2 = usePlayer.getState();
        if (s2.mode === "continuous" && s2.index < s2.queue.length - 1) {
          const nxt = s2.queue[s2.index + 1];
          fetchAudioUrl(nxt.surah, nxt.ayah, s2.reciter).catch(() => {});
        }
      })
      .catch(() => {
        if (!stale()) fail("audio.failed");
      });
  }, [loadToken, moveOn]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (status === "playing") {
      if (audio.paused && audio.src) audio.play().catch(() => usePlayer.setState({ status: "paused" }));
    } else if (audio.src && !audio.paused) {
      audio.pause();
    }
  }, [status]);

  // Pausing cancels a wait that's still running.
  useEffect(() => {
    if (status !== "playing") {
      subVerseSeeking.current = false;
      if (gapTimer.current !== null) {
        clearTimeout(gapTimer.current);
        gapTimer.current = null;
      }
    }
  }, [status]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekToken === 0) return;
    const { seekTarget } = usePlayer.getState();
    const target = Math.max(0, seekTarget);
    audio.currentTime = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.min(target, audio.duration) : target;
  }, [seekToken]);

  // Loading a file sets playbackRate back to the default, so set both.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.defaultPlaybackRate = audio.playbackRate = speed;
  }, [speed]);

  // A speed picked in the settings or in a verse's panel applies to the verse already playing.
  useEffect(() => {
    usePlayer.getState().setSpeed(settings.playbackSpeed);
  }, [settings.playbackSpeed]);

  useEffect(() => {
    const id = setInterval(() => {
      const { sleepDeadline } = usePlayer.getState();
      if (sleepDeadline && Date.now() >= sleepDeadline) usePlayer.getState().stop();
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Lock screen and headset buttons.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const cur = usePlayer.getState().current();
    if (!cur) return;
    const label = surahName ?? `Surah ${cur.surah}`;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${label}, Ayah ${cur.ayah}`,
      artist: "Quran",
      album: label,
    });
    navigator.mediaSession.setActionHandler("play", () => usePlayer.getState().resume());
    navigator.mediaSession.setActionHandler("pause", () => usePlayer.getState().pause());
    navigator.mediaSession.setActionHandler("nexttrack", () => usePlayer.getState().next());
    navigator.mediaSession.setActionHandler("previoustrack", () => usePlayer.getState().prev());
  }, [loadToken, surahName, index]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState =
      status === "playing" ? "playing" : status === "paused" ? "paused" : "none";
  }, [status]);

  // Keep the position for "Resume listening".
  useEffect(() => {
    const onHide = () => usePlayer.getState().persist();
    window.addEventListener("beforeunload", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  return null;
}
