"use client";

import * as React from "react";

import { cn } from "@ksm/shared/lib/utils";

/**
 * Wraps children in a div that gains `activeClassName` once it scrolls into view (or immediately
 * under reduced motion). Used for the payslip "print" animation on the editorial landing.
 */
export function InViewClass({
  className,
  activeClassName,
  children,
}: {
  className?: string;
  activeClassName: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const node = ref.current;
    if (
      window.matchMedia("(prefers-reduced-motion:reduce)").matches ||
      !node ||
      typeof IntersectionObserver === "undefined"
    ) {
      queueMicrotask(() => {
        if (!cancelled) setActive(true);
      });
      return () => {
        cancelled = true;
      };
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive(true);
            obs.disconnect();
          }
        }
      },
      { threshold: 0.35 },
    );
    obs.observe(node);
    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className={cn(className, active && activeClassName)}>
      {children}
    </div>
  );
}
