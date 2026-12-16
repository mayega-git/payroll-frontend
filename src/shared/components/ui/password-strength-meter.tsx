"use client";

import * as React from "react";

/** Strength level: 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong. */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return 1;
  if (score === 3) return 2;
  if (score === 4) return 3;
  return 4;
}

// red → orange → yellow → green
const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e"];

/**
 * A bar that fills and shifts from red to green as the password gets stronger.
 * `labels` (weak, fair, good, strong) are optional; when passed the level name
 * is shown next to the bar.
 */
export function PasswordStrengthMeter({
  value,
  labels,
}: {
  value: string;
  labels?: [string, string, string, string];
}) {
  const level = passwordStrength(value);
  if (level === 0) return null;
  const idx = level - 1;
  const color = COLORS[idx];
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${level * 25}%`, backgroundColor: color }}
        />
      </div>
      {labels && (
        <span className="text-[11px] font-medium" style={{ color }}>
          {labels[idx]}
        </span>
      )}
    </div>
  );
}
