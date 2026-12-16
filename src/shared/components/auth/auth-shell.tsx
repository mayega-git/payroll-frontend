import { getTranslations } from "next-intl/server";

import "@ksm/shared/styles/ksm-editorial.css";
import { LocaleSwitcher } from "@ksm/shared/components/shell/locale-switcher";
import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { Link } from "@ksm/shared/i18n/navigation";

/**
 * Editorial split auth shell shared by both apps. A branded panel on the left (dark receipt for
 * KSM Paie, cream index for KSM HRM) and the form on the right. The forms (LoginForm and the other
 * auth forms) render inside `.formside` and keep their own logic.
 */
export async function AuthShell({
  appName,
  children,
}: {
  /** Kept for call-site compatibility; the app is inferred from the build variant. */
  variant?: "hrm" | "paie";
  appName: string;
  children: React.ReactNode;
}) {
  const t = await getTranslations("auth.loginSide");
  const logo = isPaieApp ? "/payroll-logo.svg" : "/hrm-logo.svg";

  return (
    <div className="ksm-ed">
      <div className="login">
        <aside className={`side ${isPaieApp ? "pl-side" : "hl-side"}`}>
          {isPaieApp && <span className="glow" />}
          <div className="lchrome">
            <Link href="/" className="logo" style={{ gap: 10 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt={appName} style={{ height: 30 }} />
              <span className="wordmk" style={isPaieApp ? { color: "#fff" } : undefined}>
                {appName}
              </span>
            </Link>
            <LocaleSwitcher />
          </div>

          {isPaieApp ? (
            <>
              <div className="kick" style={{ marginTop: 34 }}>{t("paie.kicker")}</div>
              <div className="lead">{t("paie.lead")}</div>
              <div className="pl-receipt">
                <div className="tape-hd">
                  <span className="t">{t("paie.rNet")}</span>
                  <span className="d">07/2026</span>
                </div>
                <div className="tape-line"><span className="lbl">{t("paie.rGross")}</span><span className="val">505 000</span></div>
                <div className="tape-line neg"><span className="lbl">{t("paie.rDed")}</span><span className="val">−68 764</span></div>
                <div className="tape-net" style={{ marginTop: 10 }}>
                  <span className="lbl">{t("paie.rNet")}</span><span className="val">436 236 XAF</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="kick" style={{ marginTop: 34 }}>{t("hrm.kicker")}</div>
              <div className="lead">
                {t.rich("hrm.lead", { hl: (c) => <span className="hr-hl">{c}</span> })}
              </div>
              <p className="lsub">{t("hrm.sub")}</p>
              <div className="hl-index">
                <div className="hi"><span className="n">01</span><span className="t">{t("hrm.m1")}</span></div>
                <div className="hi"><span className="n">02</span><span className="t">{t("hrm.m2")}</span></div>
                <div className="hi"><span className="n">03</span><span className="t">{t("hrm.m3")}</span></div>
                <div className="hi"><span className="n">04</span><span className="t">{t("hrm.m4")}</span></div>
              </div>
            </>
          )}
        </aside>

        <main className="formside">
          <div className="formside-inner">
            <div className="flogo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt={appName} />
              <span className="wordmk">{appName}</span>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
