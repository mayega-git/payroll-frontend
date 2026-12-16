"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { loginErrorKey, MFA_STORAGE_KEY, type LoginStep } from "@ksm/shared/lib/login-errors";

type Challenge = Extract<LoginStep, { step: "mfa" }>;

function noSubscription(): () => void {
  return () => {};
}

function parseChallenge(raw: string | null): Challenge | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Challenge;
    return parsed?.challengeId ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Second facteur de connexion. Le noyau l'exige de tout compte au MFA actif (tout Business Actor,
 * tout administrateur) ; sans cet écran, ces comptes ne pouvaient pas entrer.
 */
export function MfaForm() {
  const t = useTranslations("auth.mfa");
  const tLogin = useTranslations("errors.login");
  const router = useRouter();
  const stored = React.useSyncExternalStore(
    noSubscription,
    () => sessionStorage.getItem(MFA_STORAGE_KEY),
    () => null,
  );
  const challenge = React.useMemo(() => parseChallenge(stored), [stored]);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    // Lu ici directement : au premier rendu, `stored` vaut encore l'instantané serveur (null).
    if (!parseChallenge(sessionStorage.getItem(MFA_STORAGE_KEY))) {
      router.replace("/login");
    }
  }, [router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!challenge || !code.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiFetch<LoginStep>("/api/auth/login/mfa", {
        method: "POST",
        body: { challengeId: challenge.challengeId, code },
      });
      sessionStorage.removeItem(MFA_STORAGE_KEY);
      if (result.step === "select_context") {
        if (result.selectionToken) sessionStorage.setItem("hrm.selectionToken", result.selectionToken);
        if (result.contexts) sessionStorage.setItem("hrm.discoveryContexts", JSON.stringify(result.contexts));
        router.push("/select-context");
        return;
      }
      router.push("/dashboard");
    } catch (cause) {
      const key = loginErrorKey(cause, "mfa");
      setError(tLogin(key));
      toast.error(tLogin(key));
      if (key === "mfaExpired") {
        sessionStorage.removeItem(MFA_STORAGE_KEY);
        router.replace("/login");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const channel = challenge?.channel === "SMS" ? t("channelSms") : t("channelEmail");

  return (
    <>
      <h1>{t("title")}</h1>
      <p className="lsub">{t("subtitle", { channel })}</p>

      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="mfa-code">{t("code")}</label>
          <input
            id="mfa-code"
            className="inp"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={10}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
          />
          {error && <div className="fielderror">{error}</div>}
        </div>

        <button type="submit" className="btn-dark" disabled={submitting || !challenge || !code.trim()}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("submit")}
          {!submitting && <span className="arw">→</span>}
        </button>
      </form>

      <div className="foothint">
        {t("resendHint")}{" "}
        <Link
          href="/login"
          onClick={() => sessionStorage.removeItem(MFA_STORAGE_KEY)}
          style={{ fontWeight: 600 }}
        >
          {t("back")}
        </Link>
      </div>
    </>
  );
}
