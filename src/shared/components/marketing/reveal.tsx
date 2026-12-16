"use client";

import * as React from "react";

import { cn } from "@ksm/shared/lib/utils";

/**
 * Scroll-reveal wrapper for the landing page: children fade/slide in once when
 * they enter the viewport. Renders visible immediately when IntersectionObserver
 * is unavailable (SEO bots, reduced environments) — content is never hidden from
 * crawlers because the initial server markup carries no `opacity-0`.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  /** Transition delay in ms — lets grids cascade. */
  delay?: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  // `null` = before hydration (render plainly visible); then false → true on intersect.
  const [visible, setVisible] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    // Already in view at hydration time → skip the animation entirely.
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setVisible(true);
      return;
    }
    setVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "transition-all duration-700 ease-out",
        visible === false && "translate-y-6 opacity-0",
        visible !== false && "translate-y-0 opacity-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
