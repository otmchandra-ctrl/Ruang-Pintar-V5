"use client";

import * as React from "react";

export interface AnimatedCounterProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  delay?: number;
}

function easeOutExpo(x: number): number {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function AnimatedCounter({
  value,
  duration = 1.2,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
  delay = 0,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = React.useState<number>(value);
  const startTimestampRef = React.useRef<number | null>(null);
  const animationFrameRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (process.env.NODE_ENV === "test" || value === 0) {
      return;
    }

    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const startAnimation = () => {
      setDisplayValue(0);
      startTimestampRef.current = null;

      const step = (timestamp: number) => {
        if (!startTimestampRef.current) startTimestampRef.current = timestamp;
        const progress = Math.min(
          (timestamp - startTimestampRef.current) / (duration * 1000),
          1
        );
        const easedProgress = easeOutExpo(progress);

        setDisplayValue(easedProgress * value);

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(step);
        } else {
          setDisplayValue(value);
        }
      };

      animationFrameRef.current = requestAnimationFrame(step);
    };

    if (delay > 0) {
      timer = setTimeout(startAnimation, delay);
    } else {
      startAnimation();
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [value, duration, delay]);

  const formatted = React.useMemo(() => {
    return displayValue.toLocaleString("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }, [displayValue, decimals]);

  return (
    <span
      className={`tabular-nums transition-colors duration-150 inline-block ${className}`}
    >
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
