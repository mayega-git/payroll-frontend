"use client";

import { ArrowLeft, Briefcase, Loader2, MailCheck, ShieldAlert, User } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@ksm/shared/components/ui/button";
import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { Field, Input } from "@ksm/shared/components/ui/input";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";

type Step = "choice" | "employee" | "management" | "sent";

/**
 * Self-service password reset entry point.
 *
 * First the user declares their account type — employees run the email reset themselves; management
 * accounts are told to contact their organisation's administrator (their credentials are reset by
 * the super admin, not self-service). The email step always ends on a neutral confirmation so the
 * form never reveals whether an account exists.
 */
export function ForgotPasswordForm() {
  const t = useTranslations("auth.forgot");
  const router = useRouter();
  const [step, setStep] = React.useState<Step>("choice");
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/forgot-password", { method: "POST", body: { principal: email.trim() } });
    } catch {
      // Neutral by design: a failure must not reveal whether the account exists.
    } finally {
      setSubmitting(false);
      setStep("sent");
    }
  }

  return (
    <div className="w-full">
      <div className="mb-7 text-center">
        <h1 className="font-serif text-[24px] font-semibold tracking-tight text-ink">{t("title")}</h1>
        <p className="mt-1.5 text-[13.5px] text-ink-3">{t(`subtitle.${step}`)}</p>
      </div>

      {step === "choice" && (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setStep("employee")}
            className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-4 text-left shadow-xs-brand transition-all hover:-translate-y-px hover:border-orange-300 hover:shadow-sm-brand"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-grad-orange text-white">
              <User className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold text-ink">
                {t(isPaieApp ? "choicePaie.self" : "choice.employee")}
              </span>
              <span className="block text-[12.5px] text-ink-3">
                {t(isPaieApp ? "choicePaie.selfHint" : "choice.employeeHint")}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStep("management")}
            className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-4 text-left shadow-xs-brand transition-all hover:-translate-y-px hover:border-orange-300 hover:shadow-sm-brand"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-bg-soft text-ink-2">
              <Briefcase className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold text-ink">
                {t(isPaieApp ? "choicePaie.managed" : "choice.management")}
              </span>
              <span className="block text-[12.5px] text-ink-3">
                {t(isPaieApp ? "choicePaie.managedHint" : "choice.managementHint")}
              </span>
            </span>
          </button>
          <BackToLogin label={t("backToLogin")} />
        </div>
      )}

      {step === "employee" && (
        <form onSubmit={submitEmail} className="flex flex-col gap-[18px]" noValidate>
          <Field label={t("emailLabel")}>
            <Input
              type="email"
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
              autoFocus
            />
          </Field>
          <Button type="submit" disabled={submitting || !email.trim()} className="mt-1 h-12 w-full text-[14px]">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("send")}
          </Button>
          <button
            type="button"
            onClick={() => setStep("choice")}
            className="mx-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("back")}
          </button>
        </form>
      )}

      {step === "management" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-7 w-7" />
          </span>
          <p className="max-w-[36ch] text-[13.5px] leading-relaxed text-ink-2">{t("management.body")}</p>
          <div className="flex w-full flex-col gap-2">
            <Button onClick={() => router.push("/login")} className="h-12 w-full text-[14px]">
              {t("backToLogin")}
            </Button>
            <button
              type="button"
              onClick={() => setStep("choice")}
              className="mx-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("back")}
            </button>
          </div>
        </div>
      )}

      {step === "sent" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-success-50 text-success-600">
            <MailCheck className="h-7 w-7" />
          </span>
          <p className="max-w-[38ch] text-[13.5px] leading-relaxed text-ink-2">{t("sent.body")}</p>
          <Button onClick={() => router.push("/login")} className="h-12 w-full text-[14px]">
            {t("backToLogin")}
          </Button>
        </div>
      )}
    </div>
  );
}

function BackToLogin({ label }: { label: string }) {
  return (
    <Link
      href="/login"
      className="mx-auto mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3 hover:text-ink"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}
