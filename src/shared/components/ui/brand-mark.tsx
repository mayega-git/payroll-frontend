/**
 * KSM HRM brand mark — "people growth": three ascending bars where the tallest
 * one becomes a person (detached head). Drawn with currentColor so it inherits
 * the tile's text color (white on the orange gradient tiles used across the app).
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <rect x="3.1" y="14.2" width="4.7" height="6.7" rx="2.35" />
      <rect x="9.65" y="10.2" width="4.7" height="10.7" rx="2.35" />
      <rect x="16.2" y="9.4" width="4.7" height="11.5" rx="2.35" />
      <circle cx="18.55" cy="5" r="2.6" />
    </svg>
  );
}
