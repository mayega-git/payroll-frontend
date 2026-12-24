"use client";

import { Check, ChevronsUpDown, LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { useSession } from "@ksm/shared/components/providers/session-provider";
import { withRolePrefix } from "@ksm/shared/components/ui/app-link";
import { clearServiceWorkerCaches } from "@ksm/shared/components/pwa/service-worker-registrar";
import { clearPersistedQueryCache } from "@ksm/shared/lib/query-persistence";
import { AppBrand, isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { clientEnv } from "@ksm/shared/env";
import { useCan } from "@ksm/shared/hooks/use-can";
import { useOrgServiceCodes } from "@ksm/shared/hooks/use-org-services";
import { Link, usePathname, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import {
  activeSlugFromPath,
  entitledSlugs,
  isMigratedRole,
  resolveCrossAppOrigin,
  type RoleSlug,
} from "@ksm/shared/lib/roles";
import { type NavItem, type NavSection, sidebarForRole } from "@ksm/shared/lib/sidebar";
import { cn } from "@ksm/shared/lib/utils";

export function Sidebar() {
  const t = useTranslations("shell");
  const tCommon = useTranslations("common");
  const tTopbar = useTranslations("shell.topbar");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { session, setSession } = useSession();

  // One account = one role. The role's slug namespaces every link the user can
  // reach and selects the sidebar config in {@link sidebarForRole}. Hrefs are
  // prefixed with the role slug for migrated roles, and left flat (legacy
  // routes) for the rest. Per-item permissions provide an additional gate.
  const entitled = React.useMemo(
    () => entitledSlugs(session?.user.roles, session?.user.permissions),
    [session?.user.roles, session?.user.permissions],
  );
  // The active workspace is the namespace we are currently browsing — this is
  // what lets a multi-role user switch between, say, Employee and Payroll.
  const slug = activeSlugFromPath(pathname, entitled);
  const prefix = isMigratedRole(slug) ? `/${slug}` : "";
  const rawSections = React.useMemo(() => sidebarForRole(slug), [slug]);
  const sections = React.useMemo(
    () =>
      rawSections.map((section) => ({
        ...section,
        items: section.items.map((item) => ({
          ...item,
          href: withRolePrefix(prefix, item.href),
        })),
      })),
    [rawSections, prefix],
  );
  const homeHref = withRolePrefix(prefix, "/dashboard");
  const slugIsPayroll = slug === "payroll-manager";
  const currentOrigin = typeof window !== "undefined" ? window.location.origin : clientEnv.NEXT_PUBLIC_APP_URL;
  const crossAppOrigin =
    slugIsPayroll !== isPaieApp
      ? resolveCrossAppOrigin(
          slugIsPayroll,
          currentOrigin,
          slugIsPayroll ? process.env.NEXT_PUBLIC_PAYROLL_APP_URL : process.env.NEXT_PUBLIC_HRM_APP_URL,
        )
      : null;

  async function logout() {
    let portalLogout: string | null | undefined;
    try {
      ({ logoutUrl: portalLogout } = await apiFetch<{ logoutUrl?: string | null }>("/api/auth/logout", {
        method: "POST",
      }));
    } catch {
      // ignore — we still clear local state
    }
    // Purge every offline store so a next user on this device can't reach the previous user's
    // data: the SW shell caches AND the persisted React Query cache (which does hold /api data).
    clearServiceWorkerCaches();
    await clearPersistedQueryCache();
    setSession(null);
    // Le portail garde sa propre session : sans ce passage, « Connexion » reconnecterait aussitôt.
    if (portalLogout) window.location.assign(portalLogout);
    else router.replace("/login");
  }

  return (
    <aside
      className={cn(
        "sticky top-0 z-30 flex h-screen w-[252px] flex-col",
        "border-r border-line bg-[#FCFAF5]",
      )}
    >
      {/* Zone 1 — fixed header: brand + workspace switcher */}
      <div className="flex-none px-3 pt-[18px]">
        <Link
          href={homeHref}
          className="flex items-center gap-3 border-b border-line-soft px-2 pb-5 pt-2"
        >
          <AppBrand
            appName={tCommon(isPaieApp ? "appNamePaie" : "appName")}
            logoClassName="h-12"
            boxClassName="h-[38px] w-[38px] rounded-[12px]"
            boxExtra="shadow-[0_0_0_1px_rgba(255,255,255,0.2)_inset,0_6px_16px_-4px_rgba(242,107,15,0.45)]"
            markClassName="h-[22px] w-[22px]"
            textClassName="font-display text-[15px] font-bold tracking-tight text-ink"
          />
        </Link>

        {/* Workspace switcher — only when the user holds more than one space */}
        {entitled.length > 1 && (
          <WorkspaceSwitcher
            entitled={entitled}
            active={slug}
            onSwitch={(target) => {
              // Cross-app switch when the target slug is served by the other app
              // (payroll-manager lives in /payroll, every other slug lives in /hrm).
              const targetIsPayroll = target === "payroll-manager";
              const needsCross = targetIsPayroll ? !isPaieApp : isPaieApp;
              if (needsCross && typeof window !== "undefined") {
                const origin = window.location.origin;
                const cross = resolveCrossAppOrigin(
                  targetIsPayroll,
                  origin,
                  targetIsPayroll ? process.env.NEXT_PUBLIC_PAYROLL_APP_URL : process.env.NEXT_PUBLIC_HRM_APP_URL,
                );
                window.location.assign(`${cross}/${locale}/${target}/dashboard`);
                return;
              }
              router.push(`/${target}/dashboard`);
            }}
            t={t}
          />
        )}
      </div>

      {/* Zone 2 — scrolling navigation */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-2 pt-2.5">
        {sections.map((section, i) => (
          <SidebarSection
            key={section.labelKey ?? section.items[0]?.href ?? i}
            section={section}
            t={t}
            pathname={pathname}
            locale={locale}
            crossAppOrigin={crossAppOrigin}
          />
        ))}
      </nav>

      {/* Zone 3 — fixed account footer */}
      {session?.user && (
        <div className="flex-none px-3 pb-[18px] pt-2">
          <div className="flex items-center gap-2.5 rounded-[12px] border border-line-soft bg-bg-dim p-3">
            <Avatar name={session.user.fullName} size="md" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] font-semibold text-ink">
                {session.user.fullName}
              </span>
              <span className="truncate text-[11px] text-ink-3">
                {t(`workspaces.${slug}`)}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label={tTopbar("logout")}
              className="ml-auto grid h-7 w-7 place-items-center rounded-[8px] text-ink-3 hover:bg-white hover:text-orange-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

function SidebarSection({
  section,
  t,
  pathname,
  locale,
  crossAppOrigin,
}: {
  section: NavSection;
  t: ReturnType<typeof useTranslations<"shell">>;
  pathname: string;
  locale: string;
  crossAppOrigin: string | null;
}) {
  // Filter the section's items by the current user's permissions
  const visibleItems = section.items.filter((item) => {
    if (!item.permission) return true;
    // We cannot call useCan in a loop here — instead inline-check via a helper component
    return true;
  });
  if (visibleItems.length === 0) return null;
  return (
    <div className="flex flex-col gap-0.5">
      {/* Header-less sections (labelKey omitted) carry utility items — e.g. a lone Dashboard
          or Account — that read better ungrouped than under a one-item header. */}
      {section.labelKey && (
        <p className="px-3 pb-1.5 pt-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">
          {t(section.labelKey)}
        </p>
      )}
      {visibleItems.map((item) => (
        <SidebarItem
          key={item.href}
          item={item}
          active={isActive(pathname, item.href)}
          t={t}
          locale={locale}
          crossAppOrigin={crossAppOrigin}
        />
      ))}
    </div>
  );
}

function SidebarItem({
  item,
  active,
  t,
  locale,
  crossAppOrigin,
}: {
  item: NavItem;
  active: boolean;
  t: ReturnType<typeof useTranslations<"shell">>;
  locale: string;
  crossAppOrigin: string | null;
}) {
  const tCommon = useTranslations("common.comingSoon");
  const can = useCan(item.permission ?? "");
  const hiddenBy = useCan(item.hideWhenPermission ?? "");
  const orgServiceCodes = useOrgServiceCodes();
  if (item.permission && !can) return null;
  if (item.hideWhenPermission && hiddenBy) return null;
  // Hide when the org holds the named service (e.g. an HRM+Payroll org hides payroll-only screens).
  if (item.hideWhenService && orgServiceCodes?.includes(item.hideWhenService)) return null;
  const Icon = item.icon;
  const cls = cn(
    "relative flex min-h-[44px] w-full items-center gap-[11px] rounded-[12px] px-3 py-3 text-[13.5px] font-medium tracking-tight transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40",
    !active && "text-ink-2 hover:bg-black/[0.04] hover:text-ink",
    active &&
      "bg-orange-50 font-semibold text-orange-700 before:absolute before:left-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-orange-500 before:content-['']",
  );
  const inner = (
    <>
      <Icon className="relative h-[18px] w-[18px] shrink-0" />
      <span className="relative">{t(item.labelKey)}</span>
      {item.comingSoon && (
        <span
          className={cn(
            "relative ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider",
            active ? "bg-orange-200 text-orange-800" : "bg-orange-100 text-orange-700",
          )}
        >
          {tCommon("pill")}
        </span>
      )}
    </>
  );

  if (crossAppOrigin) {
    return (
      <a href={`${crossAppOrigin}/${locale}${item.href}`} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={item.href} className={cls}>
      {inner}
    </Link>
  );
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Lets a multi-role user jump between their workspaces (e.g. Employee ⇄ Payroll
 * Manager). Hidden for plain employees, who hold a single space.
 */
function WorkspaceSwitcher({
  entitled,
  active,
  onSwitch,
  t,
}: {
  entitled: RoleSlug[];
  active: RoleSlug;
  onSwitch: (target: RoleSlug) => void;
  t: ReturnType<typeof useTranslations<"shell">>;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  return (
    <div ref={ref} className="relative mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-[12px] border border-line bg-white px-3 py-2.5",
          "text-left transition-colors hover:border-line-strong",
        )}
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-grad-orange text-white">
          <ChevronsUpDown className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-4">
            {t("switcher.label")}
          </span>
          <span className="block truncate text-[12.5px] font-semibold text-ink">
            {t(`workspaces.${active}`)}
          </span>
        </span>
      </button>

      {open && (
        <div
          className={cn(
            "absolute left-0 right-0 top-[calc(100%+4px)] z-40 overflow-hidden rounded-[12px]",
            "border border-line bg-white p-1 shadow-md-brand",
          )}
        >
          {entitled.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setOpen(false);
                if (s !== active) onSwitch(s);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[12.5px] transition-colors",
                s === active
                  ? "bg-orange-50 font-semibold text-orange-700"
                  : "text-ink-2 hover:bg-bg-soft",
              )}
            >
              <span className="truncate">{t(`workspaces.${s}`)}</span>
              {s === active && <Check className="ml-auto h-3.5 w-3.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
