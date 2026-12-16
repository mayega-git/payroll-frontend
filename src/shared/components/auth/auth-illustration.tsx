/**
 * Flat vector illustration for the auth pages — a person working at a desk, in the
 * brand palette, with an app-specific "screen" and floating card:
 *   • paie → a payslip on the laptop + a "Net à payer" chip
 *   • hrm  → an employee roster on the laptop + an "Employé" chip
 * Pure inline SVG (no external assets, CSP-safe), decorative (aria-hidden).
 */
export function AuthIllustration({ variant }: { variant: "hrm" | "paie" }) {
  const isPaie = variant === "paie";
  return (
    <svg
      viewBox="0 0 560 480"
      role="img"
      aria-hidden="true"
      className="h-auto w-full max-w-[520px]"
    >
      {/* soft backdrop */}
      <circle cx="280" cy="222" r="205" fill="#fff1e6" />
      <circle cx="280" cy="222" r="205" fill="url(#ai_glow)" />
      <ellipse cx="280" cy="404" rx="196" ry="20" fill="#f0e6d2" />

      <defs>
        <radialGradient id="ai_glow" cx="0.35" cy="0.25" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* plant */}
      <g>
        <path d="M408 300c-3-34 8-58 26-70-6 22-4 44 2 66" fill="none" stroke="#0d9488" strokeWidth="5" strokeLinecap="round" />
        <path d="M420 298c14-20 34-28 52-27-16 10-27 27-33 46" fill="none" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
        <path d="M416 300c-16-14-24-34-22-52 12 12 24 25 30 44" fill="none" stroke="#10b981" strokeWidth="5" strokeLinecap="round" />
        <path d="M400 300h44l-6 40a6 6 0 0 1-6 5h-20a6 6 0 0 1-6-5z" fill="#f59e0b" />
        <rect x="398" y="296" width="48" height="9" rx="4.5" fill="#fcd34d" />
      </g>

      {/* chair back */}
      <path d="M150 250c0-20 16-34 36-34s36 14 36 34v56h-72z" fill="#e8dec6" />
      <rect x="176" y="300" width="20" height="70" rx="8" fill="#d5c8aa" />
      <ellipse cx="186" cy="392" rx="46" ry="7" fill="#e8dec6" />

      {/* desk */}
      <rect x="126" y="300" width="308" height="15" rx="6" fill="#c9a86a" />
      <rect x="140" y="315" width="12" height="70" rx="4" fill="#b0813f" />
      <rect x="408" y="315" width="12" height="70" rx="4" fill="#b0813f" />

      {/* ── person ─────────────────────────────────────────────── */}
      {/* legs */}
      <path d="M196 300v-8c0-8 6-14 14-14h34c9 0 15 8 13 17l-4 5h-30v-0" fill="#2e2a4d" />
      <rect x="196" y="286" width="30" height="60" rx="14" fill="#2e2a4d" />
      <path d="M196 336c0 8 7 14 15 14h30v-16h-45z" fill="#26223f" />
      {/* shoe */}
      <path d="M236 340h18c6 0 10 4 10 9v3h-30z" fill="#1c1610" />

      {/* torso — top color differs by app for a subtle tie-in */}
      <path
        d="M200 230c0-16 13-28 30-28s30 12 30 28v46c0 8-6 14-14 14h-32c-8 0-14-6-14-14z"
        fill={isPaie ? "#f26b0f" : "#f59e0b"}
      />
      {/* arm reaching to laptop */}
      <path
        d="M252 240c14 2 28 12 40 30 5 8-1 17-10 16-14-2-26-9-38-22z"
        fill={isPaie ? "#dc560a" : "#d97706"}
      />
      <circle cx="288" cy="286" r="9" fill="#f2c9a0" />

      {/* head */}
      <path d="M210 176c0-17 13-30 30-30s30 13 30 30-13 30-30 30-30-13-30-30z" fill="#f2c9a0" />
      <path d="M210 172c0-18 14-30 31-30 18 0 30 12 31 27-8-6-19-9-31-9-9 0-15 4-18 10-4 7-3 15-3 22-6-4-10-12-10-20z" fill="#2e2a4d" />
      <circle cx="255" cy="182" r="2.6" fill="#1c1610" />

      {/* laptop */}
      <g>
        <rect x="300" y="252" width="86" height="54" rx="6" fill="#ffffff" stroke="#e8dec6" strokeWidth="2" />
        {/* screen content */}
        {isPaie ? (
          <g>
            <rect x="308" y="260" width="40" height="6" rx="3" fill="#0f0b05" />
            <rect x="308" y="272" width="70" height="4" rx="2" fill="#e8dec6" />
            <rect x="308" y="281" width="70" height="4" rx="2" fill="#e8dec6" />
            <rect x="308" y="292" width="70" height="9" rx="3" fill="#fff1e6" />
            <rect x="311" y="295" width="26" height="4" rx="2" fill="#f26b0f" />
          </g>
        ) : (
          <g>
            <rect x="308" y="260" width="34" height="6" rx="3" fill="#0f0b05" />
            <circle cx="312" cy="277" r="4" fill="#f26b0f" />
            <rect x="320" y="274" width="40" height="4" rx="2" fill="#e8dec6" />
            <circle cx="312" cy="290" r="4" fill="#3b82f6" />
            <rect x="320" y="287" width="40" height="4" rx="2" fill="#e8dec6" />
          </g>
        )}
        <path d="M294 306h98l6 8H288z" fill="#d5c8aa" />
      </g>

      {/* floating chip (product proof) */}
      <g>
        <rect x="300" y="120" width="150" height="52" rx="14" fill="#ffffff" stroke="#f0e8d4" strokeWidth="2" />
        <rect x="300" y="120" width="150" height="52" rx="14" fill="none" stroke="#ffffff" />
        <circle cx="326" cy="146" r="14" fill={isPaie ? "#fff1e6" : "#e8f8f0"} />
        {isPaie ? (
          <text x="326" y="151" textAnchor="middle" fontSize="13" fontWeight="700" fill="#dc560a">₣</text>
        ) : (
          <circle cx="326" cy="146" r="6" fill="#10b981" />
        )}
        <rect x="350" y="134" width="60" height="6" rx="3" fill="#2e281e" />
        <rect x="350" y="146" width="86" height="6" rx="3" fill="#c4bcae" />
        <rect x="350" y="156" width="44" height="6" rx="3" fill="#e8dec6" />
      </g>

      {/* little accents */}
      <circle cx="120" cy="150" r="6" fill="#ffc299" />
      <circle cx="470" cy="210" r="8" fill="#ffdcc2" />
      <circle cx="140" cy="220" r="4" fill="#fcd34d" />
    </svg>
  );
}
