"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { loginErrorKey, MFA_STORAGE_KEY, type LoginStep } from "@ksm/shared/lib/login-errors";
import { loginSchema, type LoginFormValues } from "@ksm/shared/lib/validation/auth";

export function LoginForm({ reason }: { reason?: string }) {
  const t = useTranslations("auth.login");
  const ts = useTranslations("auth.loginSide");
  const tErrors = useTranslations("errors");
  const tLogin = useTranslations("errors.login");
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  React.useEffect(() => {
    if (reason === "expired") {
      toast.warning(tErrors("unauthorized"));
    }
  }, [reason, tErrors]);

  async function onSubmit(values: LoginFormValues) {
    try {
      const result = await apiFetch<LoginStep>("/api/auth/login", { method: "POST", body: values });
      if (result.step === "select_context") {
        if (result.selectionToken) sessionStorage.setItem("hrm.selectionToken", result.selectionToken);
        if (result.contexts) sessionStorage.setItem("hrm.discoveryContexts", JSON.stringify(result.contexts));
        router.push("/select-context");
        return;
      }
      if (result.step === "mfa") {
        sessionStorage.setItem(MFA_STORAGE_KEY, JSON.stringify(result));
        router.push("/verify");
        return;
      }
      router.push("/dashboard");
    } catch (cause) {
      const key = loginErrorKey(cause, "credentials");
      if (key === "invalidCredentials") {
        setError("password", { message: tLogin(key) });
      }
      toast.error(tLogin(key));
    }
  }

  return (
    <>
      <h1>{t("title")}</h1>
      <p className="lsub">{isPaieApp ? ts("subtitlePaie") : ts("subtitleHrm")}</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="field">
          <label htmlFor="login-email">{t("email")}</label>
          <input
            id="login-email"
            className="inp"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="vous@entreprise.cm"
            {...register("email")}
          />
          {errors.email && <div className="fielderror">{errors.email.message ?? ""}</div>}
        </div>

        <div className="field">
          <label htmlFor="login-password">{t("password")}</label>
          <div className="wrapi">
            <input
              id="login-password"
              className="inp"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              {...register("password")}
            />
            <button
              type="button"
              className="ic"
              tabIndex={-1}
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? ts("hidePassword") : ts("showPassword")}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <div className="fielderror">{errors.password.message ?? ""}</div>}
        </div>

        <div className="lrow">
          <label>
            <input type="checkbox" defaultChecked />
            <span>{t("remember")}</span>
          </label>
          <Link href="/forgot-password" style={{ fontSize: 12.5, fontWeight: 600 }}>
            {t("forgot")}
          </Link>
        </div>

        <button type="submit" className="btn-dark" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isSubmitting ? t("loading") : t("submit")}
          {!isSubmitting && <span className="arw">→</span>}
        </button>
      </form>

      <div className="foothint">{ts("secure")}</div>
    </>
  );
}
