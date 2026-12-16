"use client";

import { useQuery } from "@tanstack/react-query";

import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { apiFetch } from "@ksm/shared/lib/api-client";
import type { OrganizationServicesResponse } from "@ksm/shared/server/ksm/modules/organization";

/**
 * Platform services the current organization is subscribed to. Only queried in the payroll build
 * (the sole place that needs to tell a standalone-payroll tenant from an HRM+Payroll one); cached
 * for the session.
 */
export function useOrgServices() {
  return useQuery({
    queryKey: ["org", "services"],
    queryFn: () => apiFetch<OrganizationServicesResponse>("/api/organization/services"),
    enabled: isPaieApp,
    staleTime: 5 * 60 * 1000,
  });
}

/** Uppercase resolved service codes for the current org, or `null` while unknown. */
export function useOrgServiceCodes(): string[] | null {
  const { data } = useOrgServices();
  if (!data) return null;
  const codes = data.effectiveServices?.length ? data.effectiveServices : data.subscribedServices;
  return (codes ?? []).map((c) => c.toUpperCase());
}
