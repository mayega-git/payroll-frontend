"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { LocaleSwitcher } from "@ksm/shared/components/shell/locale-switcher";
import { Link } from "@ksm/shared/i18n/navigation";
import { cn } from "@ksm/shared/lib/utils";

const ANCHORS = [
  { href: "#engine", key: "engine" },
  { href: "#compliance", key: "compliance" },
  { href: "#screen", key: "screen" },
  { href: "#faq", key: "faq" },
] as const;

/** Sticky marketing navbar: transparent on top of the hero, frosted once scrolled. */
export function LandingNav() {
  const t = useTranslations("marketingPaie.nav");
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-line-soft bg-white/80 shadow-[0_1px_20px_rgba(15,11,5,0.05)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-6 px-6">
        <a href="#top" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payroll-logo.svg" alt={t("wordmark")} className="h-14 w-auto select-none" />
          <span className="font-serif text-[19px] font-semibold tracking-tight text-ink">
            {t("wordmark")}
          </span>
        </a>

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {ANCHORS.map((a) => (
            <a
              key={a.key}
              href={a.href}
              className="rounded-[10px] px-3 py-2 text-[13.5px] font-medium text-ink-2 transition-colors hover:bg-orange-50 hover:text-orange-700"
            >
              {t(a.key)}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          <LocaleSwitcher />
          <Link
            href="/login"
            className="group inline-flex items-center gap-1.5 rounded-[12px] bg-grad-orange px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_-6px_rgba(242,107,15,0.55)] transition-all hover:-translate-y-px hover:shadow-[0_10px_28px_-6px_rgba(242,107,15,0.65)]"
          >
            {t("login")}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
