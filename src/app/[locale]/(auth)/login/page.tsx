import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { readSession } from "@ksm/shared/server/session";

const MESSAGES = { sso: "ssoFailed", unavailable: "ssoUnavailable", expired: "expired" } as const;

export default async function LoginPage({
  params,
  searchParams,
}: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // If already authenticated, send the user to the dashboard.
  const session = await readSession();
  if (session) {
    redirect("/dashboard");
  }

  const reason = (await searchParams).reason;
  const message = typeof reason === "string" ? MESSAGES[reason as keyof typeof MESSAGES] : undefined;
  const t = await getTranslations("auth.login");
  const ts = await getTranslations("auth.loginSide");

  // Mot de passe, second facteur et choix de l'organisation se font sur Yowyob One ID.
  return (
    <>
      <h1>{t("title")}</h1>
      <p className="lsub">{isPaieApp ? ts("subtitlePaie") : ts("subtitleHrm")}</p>
      {message && (
        <p role="alert" className="fielderror">
          {t(message)}
        </p>
      )}
      {/* Route serveur : <a> ordinaire, <Link> la préchargerait. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="btn-dark" href="/api/auth/sso/start">
        {t("ssoConnect")}
      </a>
      <p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/api/auth/sso/start?prompt=create">{t("ssoCreate")}</a>
      </p>
    </>
  );
}
