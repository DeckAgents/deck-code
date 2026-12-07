import { useEffect, useRef, useState } from "react";

/** One character per frame, like the onboarding survey's typed question. */
const REVEAL_INTERVAL_MS = 16;
/** A burst reveals gap/divisor characters per tick, so the view stays a few frames behind. */
const CATCH_UP_DIVISOR = 8;
/** One huge delta still catches up in a few frames instead of one janky commit. */
const MAX_STEP_PER_TICK = 512;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export interface StreamingTextReveal {
  /** The newest text, cut to the characters revealed so far. */
  readonly text: string;
  /** Whether text is revealed character by character (false for reduced motion or settled text). */
  readonly revealing: boolean;
}

/**
 * Reveals `text` a character at a time while `active`, on the survey's 16ms
 * cadence and faster during bursts. `Array.from` keeps emoji surrogate pairs whole.
 */
export function useStreamingTextReveal(text: string, active: boolean): StreamingTextReveal {
  const characters = Array.from(text);
  const charactersRef = useRef(characters);
  // Reduced motion is read once per mount; toggling it takes a reload, as the CSS animations do.
  const [reducedMotion] = useState(prefersReducedMotion);
  const reveal = active && !reducedMotion;
  const [visibleCount, setVisibleCount] = useState(() => (reveal ? 0 : characters.length));

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- feeds the newest graphemes to the running reveal interval without restarting it on every streamed token
  useEffect(() => {
    charactersRef.current = characters;
  }, [characters]);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- the reply stopped streaming or the user prefers reduced motion, so everything shows at once
  useEffect(() => {
    if (reveal) return;
    setVisibleCount(charactersRef.current.length);
  }, [reveal]);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- drives the per-character reveal interval from the reveal flag
  useEffect(() => {
    if (!reveal) return;
    const interval = window.setInterval(() => {
      setVisibleCount((current) => {
        const total = charactersRef.current.length;
        if (current >= total) return current;
        const step = Math.min(
          MAX_STEP_PER_TICK,
          Math.max(1, Math.ceil((total - current) / CATCH_UP_DIVISOR)),
        );
        return Math.min(total, current + step);
      });
    }, REVEAL_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
    };
  }, [reveal]);

  const count = Math.min(visibleCount, characters.length);
  if (!reveal || count >= characters.length) return { text, revealing: reveal };
  return { text: characters.slice(0, count).join(""), revealing: true };
}
