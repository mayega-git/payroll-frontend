"use client";

import { ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";

import { ChangePasswordForm } from "@ksm/shared/components/auth/change-password-form";
import { useSession } from "@ksm/shared/components/providers/session-provider";
import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { canSelfServicePassword } from "@ksm/shared/lib/roles";

/**
 * Payroll "My account" — the only self-service surface for a payroll manager.
 *
 * There are no employee accounts in the payroll app: a manager is either standalone (their tenant
 * subscribed to payroll only) and may change their own password, or a manager of an HRM+Paie
 * organisation, whose credentials are provisioned by that org's admin — they are told to contact
 * them. {@link canSelfServicePassword} encodes that rule (standalone = no `hrm:employee:read`).
 */
export function AccountSettings() {
  const t = useTranslations("payroll.account");
  const tc = useTranslations("common");
  const { session } = useSession();
  const canChange = canSelfServicePassword(session?.user.roles, session?.user.permissions);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: tc("appNamePaie") }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
      />

      <Card>
        <CardContent padding="lg">
          {canChange ? (
            <div className="max-w-[440px]">
              <h3 className="text-[15px] font-bold tracking-tight text-ink">{t("changeTitle")}</h3>
              <p className="mb-5 mt-1 text-[13px] text-ink-3">{t("changeSubtitle")}</p>
              <ChangePasswordForm embedded forced={false} onSuccess={async () => {}} />
            </div>
          ) : (
            <div className="flex max-w-[460px] flex-col items-start gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h3 className="text-[15px] font-bold tracking-tight text-ink">{t("managedTitle")}</h3>
              <p className="text-[13.5px] leading-relaxed text-ink-2">{t("managedBody")}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
