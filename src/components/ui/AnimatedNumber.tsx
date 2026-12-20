import { useEffect, useRef, useState } from 'react';

/** True when the user asked the OS for reduced motion (or there is no window). */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface AnimatedNumberProps {
  value: number;
  format?: (v: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts up to `value` with an ease-out curve. Screen readers get the final
 * value immediately; the animated digits are hidden from assistive tech.
 */
export function AnimatedNumber({
  value,
  format = (v) => Math.round(v).toLocaleString('en-US'),
  durationMs = 900,
  className,
}: AnimatedNumberProps) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  const fromRef = useRef(shown);

  useEffect(() => {
    if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      setShown(value);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      const next = from + (value - from) * eased;
      fromRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return (
    <span className={className}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
