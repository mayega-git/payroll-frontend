"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { useSession } from "@ksm/shared/components/providers/session-provider";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Field } from "@ksm/shared/components/ui/input";
import { useOfflineMutation } from "@ksm/shared/hooks/use-offline-mutation";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { cn } from "@ksm/shared/lib/utils";
import type { AgencyResponse } from "@ksm/shared/server/ksm/modules/organization";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { PayrollRunResponse, RunPayrollRequest } from "@ksm/shared/server/ksm/modules/payroll";

function currentPeriode(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function periodeLabel(periode: string, locale: string): string {
  const [y, m] = periode.split("-").map(Number);
  if (!y || !m) return periode;
  return new Date(y, m - 1, 1).toLocaleDateString(locale === "en" ? "en-US" : "fr-FR", {
    month: "long",
    year: "numeric",
  });
}

type RunBody = { agencyId: string | null; employeeIds: string[] };

export function NewPayrollForm() {
  const t = useTranslations("payroll");
  const tf = useTranslations("payroll.form");
  const tc = useTranslations("common");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { session } = useSession();
  const orgId = session?.workspace?.organizationId;
  const locale = (session?.user as { locale?: string })?.locale ?? "fr";

  const periode = React.useMemo(() => currentPeriode(), []);
  const [step, setStep] = React.useState<1 | 2>(1);
  const [agencyId, setAgencyId] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const seededFor = React.useRef<string | null>(null);

  const agenciesQuery = useQuery({
    queryKey: ["org", "agencies"],
    queryFn: () => apiFetch<AgencyResponse[]>("/api/agencies"),
  });
  const agencies = React.useMemo(
    () => (agenciesQuery.data ?? []).filter((a) => a.active),
    [agenciesQuery.data],
  );
  const hasAgencies = agencies.length > 0;

  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "byAgency", orgId, agencyId || "all"],
    queryFn: () => {
      const params = new URLSearchParams({ organizationId: orgId ?? "" });
      if (agencyId) params.set("agencyId", agencyId);
      return apiFetch<EmployeeResponse[]>(`/api/hrm/employees?${params}`);
    },
    enabled: step === 2 && !!orgId && (!hasAgencies || !!agencyId),
  });
  const employees = React.useMemo(
    () => (employeesQuery.data ?? []).filter((e) => e.status === "ACTIVE"),
    [employeesQuery.data],
  );

  // Enter step 2 with every employee of the chosen agency already ticked.
  React.useEffect(() => {
    const key = agencyId || "all";
    if (step === 2 && employeesQuery.data && seededFor.current !== key) {
      setSelected(new Set(employees.map((e) => e.id)));
      seededFor.current = key;
    }
  }, [step, agencyId, employees, employeesQuery.data]);

  const mutation = useOfflineMutation<RunBody, PayrollRunResponse>({
    url: "/api/hrm/payroll",
    method: "POST",
    body: (v): RunPayrollRequest => ({
      period: periode,
      agencyId: v.agencyId,
      employeeIds: v.employeeIds,
    }),
    userId: session?.user.userId ?? "",
    label: () => `${t("title")} — ${periode}`,
    queuedMessage: tc("offline.queued"),
    doneMessage: t("form.successTitle"),
    errorMessage: tErrors("unknown"),
    invalidateKey: ["hrm", "payroll", "runs"],
    onDone: (run) => router.push(`/payroll-manager/payroll/${run.id}`),
    onQueued: () => router.push("/payroll-manager/payroll"),
  });

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const canNext = !hasAgencies || !!agencyId;
  const canLaunch = selected.size > 0 && !mutation.isPending;

  function launch() {
    mutation.mutate({ agencyId: agencyId || null, employeeIds: [...selected] });
  }

  return (
    <div>
      <PageHeader
        breadcrumb={[
          { label: tc("appNamePaie") },
          { label: t("title"), href: "/payroll-manager/payroll" },
          { label: t("form.title") },
        ]}
        title={t("form.title")}
        subtitle={t("form.subtitle")}
        actions={
          <Link href="/payroll-manager/payroll">
            <Button type="button" variant="secondary">
              {tc("actions.cancel")}
            </Button>
          </Link>
        }
      />

      {/* Stepper */}
      <div className="mb-5 flex items-center gap-3 text-[12.5px] font-semibold">
        <StepPill n={1} active={step === 1} done={step > 1} label={tf("step1")} />
        <span className="h-px w-8 bg-line" />
        <StepPill n={2} active={step === 2} done={false} label={tf("step2")} />
      </div>

      {step === 1 && (
        <Card>
          <CardContent padding="lg">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label={tf("periodeLocked")}>
                <div className="flex h-12 items-center rounded-[11px] border border-line bg-bg-dim px-3.5 text-[14px] font-semibold text-ink">
                  <span className="capitalize">{periodeLabel(periode, locale)}</span>
                  <span className="ml-2 font-mono-tabular text-[12px] text-ink-3">· {periode}</span>
                </div>
              </Field>

              <Field label={tf("agencySelect")}>
                {agenciesQuery.isLoading ? (
                  <div className="flex h-12 items-center gap-2 text-[13px] text-ink-3">
                    <Loader2 className="h-4 w-4 animate-spin" /> {tc("loading")}
                  </div>
                ) : hasAgencies ? (
                  <select
                    value={agencyId}
                    onChange={(e) => {
                      setAgencyId(e.target.value);
                      seededFor.current = null;
                    }}
                    className="h-12 w-full rounded-[11px] border border-line bg-white px-3.5 text-[13.5px] text-ink shadow-xs-brand outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
                  >
                    <option value="">{tf("agencyPlaceholder")}</option>
                    {agencies.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.isHeadquarter ? " ★" : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="rounded-[11px] border border-line bg-bg-dim px-3.5 py-3 text-[12.5px] text-ink-3">
                    {tf("noAgencies")}
                  </p>
                )}
              </Field>
            </div>

            <div className="mt-6 flex justify-end">
              <Button type="button" disabled={!canNext} onClick={() => setStep(2)}>
                {tf("next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardContent padding="lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold tracking-tight text-ink">{tf("employeesTitle")}</h3>
                <p className="mt-0.5 text-[13px] text-ink-3">{tf("employeesHint")}</p>
              </div>
              {employees.length > 0 && (
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 font-mono-tabular text-[11.5px] font-semibold text-orange-700">
                    {tf("selectedCount", { count: selected.size, total: employees.length })}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelected(
                        selected.size === employees.length ? new Set() : new Set(employees.map((e) => e.id)),
                      )
                    }
                    className="text-[12.5px] font-medium text-orange-700 hover:text-orange-800"
                  >
                    {selected.size === employees.length ? tf("deselectAll") : tf("selectAll")}
                  </button>
                </div>
              )}
            </div>

            {employeesQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-ink-3">
                <Loader2 className="h-5 w-5 animate-spin text-orange-500" /> {tf("loadingEmployees")}
              </div>
            ) : employees.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-ink-3">{tf("noEmployees")}</p>
            ) : (
              <ul className="max-h-[420px] overflow-y-auto rounded-[14px] border border-line">
                {employees.map((e, i) => {
                  const on = selected.has(e.id);
                  const name = e.actorDisplayName ?? e.matricule;
                  return (
                    <li key={e.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-3 px-4 py-2.5",
                          i > 0 && "border-t border-line-soft",
                          on ? "bg-orange-50/40" : "hover:bg-bg-dim",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggle(e.id)}
                          className="h-4 w-4 rounded-[5px] border-line accent-orange-500"
                        />
                        <Avatar name={name} size="sm" tone="orange" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-ink">{name}</p>
                          <p className="font-mono-tabular text-[11px] text-ink-3">{e.matricule}</p>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            {selected.size === 0 && employees.length > 0 && (
              <p className="mt-3 text-[12px] text-warning-600">{tf("mustSelectOne")}</p>
            )}

            <div className="mt-6 flex items-center justify-between">
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                <ChevronLeft className="h-4 w-4" />
                {tf("back")}
              </Button>
              <Button type="button" disabled={!canLaunch} onClick={launch}>
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {tf("launch")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StepPill({ n, active, done, label }: { n: number; active: boolean; done: boolean; label: string }) {
  return (
    <span className={cn("flex items-center gap-2", active || done ? "text-ink" : "text-ink-4")}>
      <span
        className={cn(
          "grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold",
          active ? "bg-grad-orange text-white" : done ? "bg-orange-100 text-orange-700" : "bg-bg-dim text-ink-4",
        )}
      >
        {n}
      </span>
      {label}
    </span>
  );
}
