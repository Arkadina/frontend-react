import { useCallback, useEffect, useRef, useState } from "react";

type TimerStatus = "running" | "paused";

/**
 * What survives a reload. We store the time already accumulated (refreshed by a
 * heartbeat), never a start timestamp: if the tab is killed without `beforeunload`
 * (common on mobile), restoring from `startedAt` would count the hours the page was closed.
 */
type StoredTimer = {
  questionId: number;
  accumulatedMs: number;
  manuallyPaused: boolean;
};

type UseQuestionTimerParams = {
  attemptId: string;
  questionId: number | null;
  /** Seconds already saved for this question (e.g. from the database). */
  initialDurationTime?: number;
};

const HEARTBEAT_MS = 5000;

export function useQuestionTimer({ attemptId, questionId, initialDurationTime = 0 }: UseQuestionTimerParams) {
  const storageKey = `exam:${attemptId}:active-timer`;

  // Milliseconds committed before the current running session.
  const baseMsRef = useRef(0);
  // Start of the current running session, or null when paused.
  const startedAtRef = useRef<number | null>(null);
  const manuallyPausedRef = useRef(false);
  const questionIdRef = useRef<number | null>(null);

  // Read through a ref so a parent re-render that changes the saved duration of the
  // *current* question (it happens right after every save) doesn't restart the timer.
  const initialRef = useRef(initialDurationTime);
  initialRef.current = initialDurationTime;

  const [status, setStatus] = useState<TimerStatus>("paused");
  const [durationTime, setDurationTime] = useState(initialDurationTime);

  const totalMs = useCallback(() => {
    const running = startedAtRef.current !== null ? Date.now() - startedAtRef.current : 0;
    return baseMsRef.current + running;
  }, []);

  const persist = useCallback(() => {
    if (questionIdRef.current === null) return;
    const stored: StoredTimer = {
      questionId: questionIdRef.current,
      accumulatedMs: totalMs(),
      manuallyPaused: manuallyPausedRef.current,
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(stored));
    } catch {
      // Storage full or unavailable: the in-memory timer still works.
    }
  }, [storageKey, totalMs]);

  const start = useCallback(() => {
    if (questionIdRef.current === null || startedAtRef.current !== null) return;
    startedAtRef.current = Date.now();
    setStatus("running");
    persist();
  }, [persist]);

  /** Folds the running session into the base. Precision is kept in ms, so pauses lose nothing. */
  const stop = useCallback(() => {
    if (startedAtRef.current !== null) {
      baseMsRef.current += Date.now() - startedAtRef.current;
      startedAtRef.current = null;
    }
    setStatus("paused");
    setDurationTime(Math.round(baseMsRef.current / 1000));
    persist();
  }, [persist]);

  /**
   * Switch to a new question. Depends on the question only, not on its saved duration.
   */
  useEffect(() => {
    questionIdRef.current = questionId;
    startedAtRef.current = null;
    manuallyPausedRef.current = false;

    if (questionId === null) {
      baseMsRef.current = 0;
      setDurationTime(0);
      setStatus("paused");
      return;
    }

    let baseMs = Math.max(0, initialRef.current) * 1000;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const stored: StoredTimer = JSON.parse(raw);
        // Same question after a reload: keep whichever total is larger
        // (local heartbeat may be ahead of the last database save).
        if (stored.questionId === questionId && Number.isFinite(stored.accumulatedMs)) {
          baseMs = Math.max(baseMs, stored.accumulatedMs);
          manuallyPausedRef.current = !!stored.manuallyPaused;
        }
      }
    } catch {
      localStorage.removeItem(storageKey);
    }

    baseMsRef.current = baseMs;
    setDurationTime(Math.round(baseMs / 1000));

    if (!manuallyPausedRef.current && document.visibilityState === "visible") {
      start();
    } else {
      setStatus("paused");
      persist();
    }
  }, [questionId, storageKey, start, persist]);

  /** Heartbeat: keeps the stored total fresh and the displayed seconds ticking. */
  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => {
      setDurationTime(Math.round(totalMs() / 1000));
      persist();
    }, HEARTBEAT_MS);
    return () => window.clearInterval(id);
  }, [status, totalMs, persist]);

  /** Only time with the tab visible counts. */
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stop();
      } else if (!manuallyPausedRef.current) {
        start();
      }
    };
    const onPageHide = () => stop();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onPageHide);
    };
  }, [start, stop]);

  const pause = useCallback(() => {
    manuallyPausedRef.current = true;
    stop();
  }, [stop]);

  const resume = useCallback(() => {
    manuallyPausedRef.current = false;
    start();
  }, [start]);

  /**
   * Total seconds spent on the current question so far, for saving.
   * Does NOT stop the timer: if the user stays on the question (e.g. the save on the
   * last question fails validation) it keeps counting from the same total, and the next
   * save can never write 0. Switching questions is what moves the timer on.
   */
  const finalize = useCallback(() => {
    const seconds = Math.round(totalMs() / 1000);
    setDurationTime(seconds);
    persist();
    return seconds;
  }, [totalMs, persist]);

  /** Seconds of the current running session only. */
  const getCurrentElapsed = useCallback(
    () => (startedAtRef.current !== null ? Math.floor((Date.now() - startedAtRef.current) / 1000) : 0),
    [],
  );

  return {
    status,
    durationTime,
    isRunning: status === "running",
    isPaused: status === "paused",
    pause,
    resume,
    finalize,
    getCurrentElapsed,
  };
}
