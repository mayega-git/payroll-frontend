import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { CountUp } from "@ksm/shared/components/marketing/count-up";
import { BrandMark } from "@ksm/shared/components/ui/brand-mark";
import { cn } from "@ksm/shared/lib/utils";

/* Framed "screenshot" of the real payroll-run screen — the PayFit move: show the
 * actual product, not an abstract illustration. Pure CSS/SVG, bilingual. */

function WindowChrome({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-line-soft bg-bg-dim px-4 py-2.5">
      <span className="flex gap-1.5">
        <i className="h-2.5 w-2.5 rounded-full bg-danger-500/45" />
        <i className="h-2.5 w-2.5 rounded-full bg-warning-500/45" />
        <i className="h-2.5 w-2.5 rounded-full bg-success-500/45" />
      </span>
      <span className="mx-auto rounded-md bg-white px-4 py-1 font-mono-tabular text-[10.5px] text-ink-3">
        {title}
      </span>
    </div>
  );
}

function Rail({ active }: { active: number }) {
  return (
    <div className="hidden w-[52px] flex-col items-center gap-2 border-r border-line-soft bg-[linear-gradient(180deg,#FFFFFF_0%,#FCF8EF_100%)] py-3 sm:flex">
      <span className="mb-1 grid h-8 w-8 place-items-center rounded-[9px] bg-grad-orange text-white">
        <BrandMark className="h-4 w-4" />
      </span>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn(
            "h-8 w-8 rounded-[9px]",
            i === active ? "bg-grad-orange opacity-90" : "bg-bg-soft",
          )}
        />
      ))}
    </div>
  );
}

function Initials({ children, tone }: { children: string; tone: string }) {
  return (
    <span
      className={cn(
        "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white",
        tone,
      )}
    >
      {children}
    </span>
  );
}

const ROWS = [
  { i: "AN", tone: "bg-grad-orange", name: "Awa N.", mat: "MU-0142", gross: "850 000", cnps: "−35 700", tax: "−74 250", net: "724 615" },
  { i: "JK", tone: "bg-grad-blue", name: "Jean K.", mat: "MU-0088", gross: "1 200 000", cnps: "−50 400", tax: "−132 000", net: "1 002 600" },
  { i: "MT", tone: "bg-grad-violet", name: "Marie T.", mat: "MU-0203", gross: "620 000", cnps: "−26 040", tax: "−44 800", net: "543 160" },
  { i: "PE", tone: "bg-grad-teal", name: "Paul E.", mat: "MU-0117", gross: "480 000", cnps: "−20 160", tax: "−28 900", net: "424 940" },
];

/** The page where payroll is computed: employees × gross → contributions → net. */
export async function PayrollRunScreen() {
  const t = await getTranslations("marketingPaie.screen");

  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white shadow-[0_40px_90px_-24px_rgba(15,11,5,0.28)]">
      <WindowChrome title={t("chrome")} />
      <div className="flex">
        <Rail active={1} />
        <div className="min-w-0 flex-1 p-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-600">
                {t("kicker")}
              </div>
              <h3 className="mt-1 font-serif text-[20px] font-semibold leading-tight text-ink">
                {t("title")}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-600 ring-1 ring-success-500/20">
              <Check className="h-3 w-3" />
              {t("status")}
            </span>
          </div>

          <div className="mt-1 overflow-hidden">
            <div className="grid grid-cols-[1.6fr_1fr_1fr] items-center gap-2 border-b border-line-soft py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-4 sm:grid-cols-[1.8fr_1fr_1fr_1fr_1.1fr]">
              <span>{t("colEmployee")}</span>
              <span className="hidden text-right sm:block">{t("colGross")}</span>
              <span className="hidden text-right sm:block">{t("colCnps")}</span>
              <span className="text-right">{t("colTax")}</span>
              <span className="text-right text-orange-600">{t("colNet")}</span>
            </div>
            {ROWS.map((r) => (
              <div
                key={r.mat}
                className="grid grid-cols-[1.6fr_1fr_1fr] items-center gap-2 border-b border-line-soft py-2.5 sm:grid-cols-[1.8fr_1fr_1fr_1fr_1.1fr]"
              >
                <span className="flex items-center gap-2.5">
                  <Initials tone={r.tone}>{r.i}</Initials>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">
                      {r.name}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-ink-4">{r.mat}</span>
                  </span>
                </span>
                <span className="hidden text-right font-mono-tabular text-[12px] text-ink-2 sm:block">
                  {r.gross}
                </span>
                <span className="hidden text-right font-mono-tabular text-[12px] text-ink-3 sm:block">
                  {r.cnps}
                </span>
                <span className="text-right font-mono-tabular text-[12px] text-ink-3">{r.tax}</span>
                <span className="text-right font-mono-tabular text-[12.5px] font-bold text-ink">
                  {r.net}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-[linear-gradient(135deg,#FFF4EB,#FFEAD8)] px-4 py-3">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-2">
              {t("totalLabel")}
            </span>
            <span className="font-mono-tabular text-[17px] font-extrabold text-orange-700">
              <CountUp to={92480300} suffix=" XAF" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
