"use client";

import { useEffect, useState } from "react";
import type { FocusRequest } from "@/presentation/auth/types";

/**
 * Counts down to a deadline. Time left is worked out from the clock on every tick,
 * so it stays right even when a background tab slows the timer down.
 */
export function useCountdown() {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= deadline) setDeadline(null);
    }, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  function start(seconds: number) {
    const t = Date.now();
    setTotal(seconds);
    setNow(t);
    setDeadline(t + seconds * 1000);
  }

  const secondsLeft = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
  return { secondsLeft, total, start };
}

/** 892 → "14:52". */
export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Asks the form to move keyboard focus to a field (after validation or an error). */
export function useFocusRequest<F extends string>() {
  const [request, setRequest] = useState<FocusRequest | null>(null);
  function focus(name: F) {
    setRequest((r) => ({ name, key: (r?.key ?? 0) + 1 }));
  }
  return [request, focus] as const;
}

/** Form values and per-field errors; editing a field clears its error. */
export function useAuthForm<F extends string, E>(initial: Record<F, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<F, E>>>({});

  function change(name: F, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  return { values, setValues, errors, setErrors, change };
}
