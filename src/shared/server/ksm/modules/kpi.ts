import "server-only";

import { callKsm } from "@ksm/shared/server/ksm/client";
import type { AppSession } from "@ksm/shared/lib/types/auth";

export type RhKpiSnapshotResponse = {
  id: string;
  organizationId: string;
  periode: string;
  effectifTotal: number;
  effectifActif: number;
  tauxTurnover: number;
  tauxAbsenteisme: number;
  masseSalariale: number;
  couvertureCompetences: number;
  createdAt: string;
};

export type CreateRhKpiSnapshotRequest = {
  organizationId?: string;
  periode: string;
  effectifTotal: number;
  effectifActif: number;
  tauxTurnover: number;
  tauxAbsenteisme: number;
  masseSalariale: number;
  couvertureCompetences: number;
};

export function listKpiSnapshots(session: AppSession, organizationId?: string) {
  const orgId = organizationId ?? session.workspace?.organizationId;
  if (!orgId) throw new Error("organizationId is required");
  const params = new URLSearchParams({ orgId });
  return callKsm<RhKpiSnapshotResponse[]>(
    `/api/v1/hrm/kpi?${params}`,
    {},
    { session },
  );
}

export function createKpiSnapshot(
  session: AppSession,
  body: CreateRhKpiSnapshotRequest,
) {
  const organizationId = body.organizationId ?? session.workspace?.organizationId;
  if (!organizationId) throw new Error("organizationId is required");
  return callKsm<RhKpiSnapshotResponse>(
    "/api/v1/hrm/kpi",
    { method: "POST", body: { ...body, organizationId } },
    { session },
  );
}
