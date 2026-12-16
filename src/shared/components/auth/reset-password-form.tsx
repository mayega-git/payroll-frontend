"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@ksm/shared/components/ui/button";
import { Field } from "@ksm/shared/components/ui/input";
import { PasswordInput } from "@ksm/shared/components/ui/password-input";
import { PasswordStrengthMeter } from "@ksm/shared/components/ui/password-strength-meter";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { resetPasswordSchema, type ResetPasswordFormValues } from "@ksm/shared/lib/validation/auth";

/**
 * Where the reset email link lands: set a new password using the one-time token from the URL.
 * On success the user is sent to the login screen.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth.reset");
  const tValidation = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const [done, setDone] = React.useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const newPassword = watch("newPassword");
  const confirmPassword = watch("confirmPassword");
  const showMatch = confirmPassword.length > 0;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = passwordsMatch && !isSubmitting;

  function lookup(key?: string): string | undefined {
    if (!key) return undefined;
    const parts = key.startsWith("validation.") ? key.slice("validation.".length) : key;
    try {
      return tValidation(parts);
    } catch {
      return key;
    }
  }

  async function onSubmit(values: ResetPasswordFormValues) {
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: { token, newPassword: values.newPassword },
      });
      setDone(true);
    } catch (cause) {
      toast.error(cause instanceof BffApiError ? cause.message : tErrors("unknown"));
    }
  }

  if (!token) {
    return (
      <div className="w-full text-center">
        <h1 className="font-serif text-[24px] font-semibold tracking-tight text-ink">{t("invalidTitle")}</h1>
        <p className="mt-1.5 text-[13.5px] text-ink-3">{t("invalidBody")}</p>
        <Link href="/forgot-password" className="mt-5 inline-block text-[13px] font-semibold text-orange-700 hover:text-orange-800">
          {t("restart")}
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex w-full flex-col items-center gap-4 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-success-50 text-success-600">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="font-serif text-[22px] font-semibold tracking-tight text-ink">{t("doneTitle")}</h1>
        <p className="max-w-[38ch] text-[13.5px] leading-relaxed text-ink-2">{t("doneBody")}</p>
        <Button onClick={() => router.push("/login")} className="h-12 w-full text-[14px]">
          {t("goToLogin")}
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-7 text-center">
        <h1 className="font-serif text-[24px] font-semibold tracking-tight text-ink">{t("title")}</h1>
        <p className="mt-1.5 text-[13.5px] text-ink-3">{t("subtitle")}</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <Field label={t("new")} hint={t("constraints")} error={lookup(errors.newPassword?.message)}>
          <PasswordInput
            autoComplete="new-password"
            className="h-12"
            showLabel={t("show")}
            hideLabel={t("hide")}
            {...register("newPassword")}
          />
          <PasswordStrengthMeter
            value={newPassword}
            labels={[t("strength.weak"), t("strength.fair"), t("strength.good"), t("strength.strong")]}
          />
        </Field>
        <Field label={t("confirm")} error={lookup(errors.confirmPassword?.message)}>
          <PasswordInput
            autoComplete="new-password"
            className="h-12"
            showLabel={t("show")}
            hideLabel={t("hide")}
            {...register("confirmPassword")}
          />
        </Field>
        {showMatch && (
          <p
            className={`-mt-1 flex items-center gap-1.5 text-[12px] font-medium ${
              passwordsMatch ? "text-success-600" : "text-danger-600"
            }`}
          >
            {passwordsMatch ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            {passwordsMatch ? t("match") : t("mismatch")}
          </p>
        )}
        <Button type="submit" disabled={!canSubmit} className="mt-1 h-12 w-full text-[14px]">
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("submit")}
        </Button>
      </form>
    </div>
  );
}
