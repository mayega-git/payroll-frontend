import { getTranslations } from "next-intl/server";

import "@ksm/shared/styles/ksm-editorial.css";
import { InViewClass } from "@ksm/shared/components/marketing/in-view-class";
import { LocaleSwitcher } from "@ksm/shared/components/shell/locale-switcher";
import { Link } from "@ksm/shared/i18n/navigation";

/* KSM Paie — landing, refonte éditoriale. Signature : la bande de paie qui s'imprime. */

const COMPLIANCE = ["1", "2", "3", "4", "5", "6"] as const;
const RUN_ROWS = [
  { emp: "A. Mbarga", gross: "505 000", ded: "−68 764", net: "436 236", status: "paid" },
  { emp: "F. Ngo Bell", gross: "720 000", ded: "−108 240", net: "611 760", status: "paid" },
  { emp: "J. Tchoua", gross: "380 000", ded: "−49 020", net: "330 980", status: "pending" },
  { emp: "S. Fotso", gross: "915 000", ded: "−148 300", net: "766 700", status: "paid" },
] as const;
const FAQ = ["1", "2", "3"] as const;

export async function Landing() {
  const t = await getTranslations("paieLanding");
  const year = new Date().getFullYear();

  return (
    <div className="ksm-ed" style={{ background: "var(--cream)" }}>
      {/* masthead */}
      <div className="wrap">
        <header className="mast">
          <Link href="/" className="logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/payroll-logo.svg" alt={t("nav.wordmark")} />
            <span className="wordmk">{t("nav.wordmark")}</span>
          </Link>
          <nav>
            <a href="#engine">{t("nav.engine")}</a>
            <a href="#compliance">{t("nav.compliance")}</a>
            <a href="#product">{t("nav.product")}</a>
            <a href="#faq">{t("nav.faq")}</a>
          </nav>
          <div className="right">
            <div className="ticker" aria-hidden="true">
              <span>
                XAF · CNPS 4,2% · IRPP · CAC/CFC · <b className="tkr-up">NET ▲</b> · CNPS 4,2% · IRPP ·
                CAC/CFC · <b className="tkr-up">NET ▲</b> ·{" "}
              </span>
            </div>
            <LocaleSwitcher />
            <Link href="/login" className="btn-dark" style={{ padding: "9px 16px", fontSize: 13 }}>
              {t("nav.login")} <span className="arw">→</span>
            </Link>
          </div>
        </header>
      </div>

      {/* hero */}
      <div className="wrap">
        <div className="pa-hero">
          <div>
            <div className="editionline">{t("edition")}</div>
            <h1 className="pa-h1">{t.rich("hero.title", { em: (c) => <em>{c}</em> })}</h1>
            <p className="pa-sub">{t("hero.sub")}</p>
            <div className="pa-cta">
              <Link href="/login" className="btn-or">
                {t("hero.signin")} <span className="arw">→</span>
              </Link>
              <a href="#engine" className="btn-ghost">
                {t("hero.engine")} <span className="arw">→</span>
              </a>
            </div>
            <div className="pa-arts">
              <div className="pa-art"><b>{t("arts.a1code")}</b><span>{t("arts.a1")}</span></div>
              <div className="pa-art"><b>{t("arts.a2code")}</b><span>{t("arts.a2")}</span></div>
              <div className="pa-art"><b>{t("arts.a3code")}</b><span>{t("arts.a3")}</span></div>
            </div>
          </div>

          <InViewClass className="tape" activeClassName="printing">
            <div className="tape-hd">
              <span className="t">{t("tape.title")}</span>
              <span className="d">{t("tape.ref")}</span>
            </div>
            <div className="tape-line"><span className="lbl">{t("tape.base")}</span><span className="val">450 000</span></div>
            <div className="tape-line"><span className="lbl">{t("tape.bonus")}</span><span className="val">25 000</span></div>
            <div className="tape-line"><span className="lbl">{t("tape.transport")}</span><span className="val">30 000</span></div>
            <div className="tape-brut"><span className="lbl">{t("tape.brut")}</span><span className="val">505 000</span></div>
            <div className="tape-line neg"><span className="lbl">CNPS · 4,2 %</span><span className="val">−21 210</span></div>
            <div className="tape-line neg"><span className="lbl">IRPP</span><span className="val">−38 640</span></div>
            <div className="tape-line neg sub"><span className="lbl">CAC · 10 % IRPP</span><span className="val">−3 864</span></div>
            <div className="tape-line neg sub"><span className="lbl">CFC · 1 %</span><span className="val">−5 050</span></div>
            <div className="tape-net"><span className="lbl">{t("tape.net")}</span><span className="val">436 236</span></div>
            <div className="tape-stamp">{t("tape.stamp")}</div>
          </InViewClass>
        </div>
      </div>

      {/* engine dark */}
      <div id="engine" className="engine">
        <span className="glow" />
        <div className="wrap">
          <div className="kick">{t("engine.kick")}</div>
          <h2>{t("engine.title")}</h2>
          <p className="esub">{t("engine.sub")}</p>
          <div className="flow">
            <span className="step">BRUT</span><span className="ar">→</span>
            <span className="step">CNPS</span><span className="ar">→</span>
            <span className="step">IRPP</span><span className="ar">→</span>
            <span className="step">CAC / CFC</span><span className="ar">→</span>
            <span className="step net">{t("engine.net")}</span>
          </div>
          <div className="foot"><span className="dot" /><span>{t("engine.foot")}</span></div>
        </div>
      </div>

      {/* compliance */}
      <div id="compliance" className="wrap">
        <section className="sec">
          <div className="sechead">
            <div className="kick">{t("compliance.kick")}</div>
            <h2>{t("compliance.title")}</h2>
            <p>{t("compliance.sub")}</p>
          </div>
          <div className="cols">
            {COMPLIANCE.map((n, i) => (
              <div className="col-it" key={n}>
                <div className="n">{String(i + 1).padStart(2, "0")}</div>
                <h3>{t(`compliance.i${n}t`)}</h3>
                <p>{t(`compliance.i${n}d`)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* product screen */}
      <div id="product" className="wrap">
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sechead">
            <div className="kick">{t("product.kick")}</div>
            <h2>{t("product.title")}</h2>
          </div>
          <div className="screen">
            <div className="bar">
              <span className="tl" /><span className="tl" /><span className="tl" />
              <span className="ti">{t("product.chrome")}</span>
              <span className="badge">{t("product.sealed")}</span>
            </div>
            <table className="ptab">
              <thead>
                <tr>
                  <th>{t("product.colEmp")}</th>
                  <th style={{ textAlign: "right" }}>{t("product.colGross")}</th>
                  <th style={{ textAlign: "right" }}>{t("product.colDed")}</th>
                  <th style={{ textAlign: "right" }}>{t("product.colNet")}</th>
                  <th>{t("product.colStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {RUN_ROWS.map((r) => (
                  <tr key={r.emp}>
                    <td className="emp">{r.emp}</td>
                    <td className="num">{r.gross}</td>
                    <td className="num">{r.ded}</td>
                    <td className="num">{r.net}</td>
                    <td>
                      <span className={`pill ${r.status === "paid" ? "ok" : "wait"}`}>
                        {t(`product.${r.status}`)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* faq */}
      <div id="faq" className="wrap">
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sechead">
            <div className="kick">{t("faq.kick")}</div>
            <h2>{t("faq.title")}</h2>
          </div>
          <div className="faq" style={{ marginTop: 24 }}>
            {FAQ.map((n, i) => (
              <details key={n} open={i === 0}>
                <summary><span className="q">{t(`faq.q${n}`)}</span><span className="pm">+</span></summary>
                <div className="a">{t(`faq.a${n}`)}</div>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* finale */}
      <div className="wrap">
        <section className="finale">
          <div className="kick">{t("finale.kick")}</div>
          <h2>{t("finale.title")}</h2>
          <div className="actions">
            <Link href="/login" className="btn-or">{t("finale.signin")} <span className="arw">→</span></Link>
            <a href="#engine" className="btn-ghost">{t("finale.engine")} <span className="arw">→</span></a>
          </div>
        </section>
      </div>

      {/* footer */}
      <footer className="foot">
        <div className="wrap">
          <div className="top">
            <div>
              <Link href="/" className="logo" style={{ display: "flex", alignItems: "center", gap: 11 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/payroll-logo.svg" alt={t("nav.wordmark")} style={{ height: 40 }} />
                <span className="wordmk">{t("nav.wordmark")}</span>
              </Link>
              <p className="tag">{t("footer.tag")}</p>
            </div>
            <div className="cols2">
              <div>
                <h4>{t("footer.product")}</h4>
                <div className="lk">
                  <a href="#engine">{t("footer.linkEngine")}</a>
                  <a href="#compliance">{t("footer.linkCompliance")}</a>
                  <a href="#product">{t("footer.linkProduct")}</a>
                </div>
              </div>
              <div>
                <h4>{t("footer.account")}</h4>
                <div className="lk">
                  <Link href="/login">{t("footer.signin")}</Link>
                  <Link href="/forgot-password">{t("footer.forgot")}</Link>
                </div>
              </div>
            </div>
          </div>
          <div className="cp">{t("footer.copyright", { year })}</div>
        </div>
      </footer>
    </div>
  );
}
