"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Field } from "@ksm/shared/components/ui/input";
import { PasswordInput } from "@ksm/shared/components/ui/password-input";
import { PasswordStrengthMeter } from "@ksm/shared/components/ui/password-strength-meter";
import { useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { changePasswordSchema, type ChangePasswordFormValues } from "@ksm/shared/lib/validation/auth";

export function ChangePasswordForm({
  forced,
  embedded = false,
  onSuccess,
}: {
  forced: boolean;
  embedded?: boolean;
  onSuccess?: () => void | Promise<void>;
}) {
  const t = useTranslations("auth.changePassword");
  const tValidation = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const newPassword = watch("newPassword");
  const confirmPassword = watch("confirmPassword");
  const showMatch = confirmPassword.length > 0;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = passwordsMatch && !isSubmitting;

  function lookup(key?: string): string | undefined {
    if (!key) return undefined;
    // Try the validation namespace (keys like "validation.password.minLength")
    const parts = key.startsWith("validation.") ? key.slice("validation.".length) : key;
    try {
      return tValidation(parts);
    } catch {
      return key;
    }
  }

  async function onSubmit(values: ChangePasswordFormValues) {
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      toast.success(t("title"));
      if (onSuccess) {
        await onSuccess();
      } else {
        router.push("/dashboard");
      }
    } catch (cause) {
      if (cause instanceof BffApiError) {
        toast.error(cause.message);
      } else {
        toast.error(tErrors("unknown"));
      }
    }
  }

  const form = (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field label={t("current")} error={lookup(errors.currentPassword?.message)}>
        <PasswordInput
          autoComplete="current-password"
          showLabel={t("show")}
          hideLabel={t("hide")}
          {...register("currentPassword")}
        />
      </Field>
      <Field
        label={t("new")}
        hint={t("constraints")}
        error={lookup(errors.newPassword?.message)}
      >
        <PasswordInput
          autoComplete="new-password"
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

      <Button type="submit" disabled={!canSubmit} className="mt-2 w-full">
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("submit")}
      </Button>
    </form>
  );

  if (embedded) {
    return form;
  }

  return (
    <Card>
      <CardContent padding="lg">
        <div className="mb-6 text-center">
          <h1 className="font-display text-[24px] font-bold tracking-tight text-ink">
            {t("title")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-ink-3">
            {forced ? t("subtitle") : t("title")}
          </p>
        </div>
        {form}
      </CardContent>
    </Card>
  );
}
