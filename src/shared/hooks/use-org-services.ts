"use client";

import { useQuery } from "@tanstack/react-query";

import { useSession } from "@ksm/shared/components/providers/session-provider";
import { isPaieApp } from "@ksm/shared/components/ui/app-brand";
import { apiFetch } from "@ksm/shared/lib/api-client";
import type { OrganizationServicesResponse } from "@ksm/shared/server/ksm/modules/organization";

/**
 * Platform services the current organization is subscribed to. Scoped by organizationId so
 * switching organizations never serves stale service flags from the previous organization's cache.
 */
export function useOrgServices() {
  const { session } = useSession();
  const orgId = session?.workspace?.organizationId ?? null;
  return useQuery({
    queryKey: ["org", "services", orgId],
    queryFn: () => apiFetch<OrganizationServicesResponse>("/api/organization/services"),
    enabled: isPaieApp && Boolean(orgId),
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
