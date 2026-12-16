"use client";

import { BadgeCheck, Check, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { CountUp } from "@ksm/shared/components/marketing/count-up";
import { BrandMark } from "@ksm/shared/components/ui/brand-mark";
import { cn } from "@ksm/shared/lib/utils";

const FR = new Intl.NumberFormat("fr-FR");
const GROSS = 850000;
const CNPS = 35700;
const IRPP = 74250;
const CAC_CFC = 15435;
const NET = GROSS - CNPS - IRPP - CAC_CFC; // 724 615

/** The hero signature: a payslip that visibly computes itself — gross minus
 *  CNPS / IRPP / CAC-CFC, net counted up, then a Mobile Money "sent" chip. */
export function LivePayslip() {
  const t = useTranslations("marketingPaie.livePayslip");
  const ref = React.useRef<HTMLDivElement>(null);
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setShown(true)),
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const deductions: Array<{ key: string; label: string; amount: number }> = [
    { key: "cnps", label: t("cnps"), amount: CNPS },
    { key: "irpp", label: t("irpp"), amount: IRPP },
    { key: "cacCfc", label: t("cacCfc"), amount: CAC_CFC },
  ];

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[440px]">
      {/* glow */}
      <span
        aria-hidden="true"
        className="absolute -inset-6 -z-10 rounded-[32px] bg-orange-400/15 blur-3xl"
      />

      <div className="rounded-[20px] border border-line bg-white p-6 shadow-[0_30px_80px_-20px_rgba(15,11,5,0.25)]">
        {/* header */}
        <div className="flex items-center justify-between border-b border-line-soft pb-4">
          <div>
            <div className="font-display text-[15px] font-bold uppercase tracking-tight text-ink">
              {t("title")}
            </div>
            <div className="font-mono-tabular text-[10.5px] text-ink-3">{t("ref")}</div>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-grad-orange text-white shadow-[0_6px_16px_-4px_rgba(242,107,15,0.45)]">
            <BrandMark className="h-5 w-5" />
          </span>
        </div>

        {/* gross */}
        <Row
          shown={shown}
          delay={0}
          label={t("gross")}
          value={`${FR.format(GROSS)}`}
          strong
        />

        {/* deductions cascade */}
        {deductions.map((d, i) => (
          <Row
            key={d.key}
            shown={shown}
            delay={220 + i * 200}
            label={d.label}
            value={`− ${FR.format(d.amount)}`}
            muted
          />
        ))}

        {/* net — counts up */}
        <div
          className={cn(
            "mt-3 flex items-center justify-between rounded-[13px] bg-[linear-gradient(135deg,#FFF4EB,#FFEAD8)] px-4 py-3.5 transition-all duration-500",
            !shown && "translate-y-1 opacity-0",
          )}
          style={{ transitionDelay: "980ms" }}
        >
          <span className="text-[13px] font-bold uppercase tracking-tight text-ink">
            {t("net")}
          </span>
          <span className="font-mono-tabular text-[17px] font-extrabold text-orange-700">
            {shown ? <CountUp to={NET} suffix=" XAF" /> : `${FR.format(NET)} XAF`}
          </span>
        </div>

        {/* mobile money sent */}
        <div
          className={cn(
            "mt-3 flex items-center gap-2 rounded-[11px] border border-success-500/25 bg-success-50 px-3 py-2.5 transition-all duration-500",
            !shown && "translate-y-1 opacity-0",
          )}
          style={{ transitionDelay: "1400ms" }}
        >
          <Smartphone className="h-4 w-4 text-success-600" />
          <span className="text-[12px] font-semibold text-success-700">
            {t("momo")} · +237 6•• •• •• 42
          </span>
          <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-bold text-success-600">
            {t("sent")}
            <Check className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      {/* floating compliance badge */}
      <div className="absolute -right-3 top-8 hidden animate-[mockfloat_5s_ease-in-out_infinite] items-center gap-2 rounded-[13px] border border-line bg-white px-3.5 py-2.5 shadow-md-brand sm:flex">
        <BadgeCheck className="h-4 w-4 text-success-500" />
        <span className="text-[12px] font-semibold text-ink">{t("badge")}</span>
      </div>

      <p className="mt-4 text-center text-[12.5px] text-ink-3">{t("caption")}</p>
    </div>
  );
}

function Row({
  shown,
  delay,
  label,
  value,
  muted,
  strong,
}: {
  shown: boolean;
  delay: number;
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-b border-dashed border-line-soft py-2.5 transition-all duration-500",
        !shown && "translate-x-3 opacity-0",
      )}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <span
        className={cn(
          "text-[12.5px]",
          strong ? "font-semibold text-ink-2" : muted ? "text-ink-3" : "text-ink-2",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "font-mono-tabular text-[13px]",
          strong ? "font-bold text-ink" : "text-ink-3",
        )}
      >
        {value}
      </span>
    </div>
  );
}
