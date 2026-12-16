import "server-only";

import { callKsm } from "@ksm/shared/server/ksm/client";
import type { AppSession } from "@ksm/shared/lib/types/auth";

export type AptitudeResult =
  | "APTE"
  | "APTE_AVEC_RESTRICTIONS"
  | "INAPTE_TEMPORAIRE"
  | "INAPTE_DEFINITIF";

/** Occupational-health visit types (médecine du travail). */
export type VisitType = "EMBAUCHE" | "PERIODIQUE" | "REPRISE" | "PRE_REPRISE" | "SPONTANEE";

/** Fitness conclusion only (no clinical detail) — what HR is allowed to see. */
export type MedicalFitnessResponse = {
  id: string;
  employeeId: string;
  visitType: VisitType | null;
  dateVisite: string;
  resultatAptitude: AptitudeResult;
  restrictions: string | null;
  prochaineEcheance: string;
};

export type ConvocationStatus = "PENDING" | "HONORED" | "CANCELLED";

export type MedicalConvocationResponse = {
  id: string;
  employeeId: string;
  visitType: VisitType;
  dateConvocation: string;
  motif: string | null;
  statut: ConvocationStatus;
};

export type CreateMedicalConvocationRequest = {
  employeeId: string;
  visitType: VisitType;
  dateConvocation: string;
  motif?: string | null;
};

export type MedicalVisitResponse = {
  id: string;
  employeeId: string;
  visitType: VisitType | null;
  motif: string | null;
  dateVisite: string;
  medecin: string;
  resultatAptitude: AptitudeResult;
  restrictions: string | null;
  prochaineEcheance: string;
  certificatFileId: string | null;
};

export type MedicalCertificateResponse = {
  id: string;
  employeeId: string;
  typeCertificat: string;
  dateEmission: string;
  dateExpiration: string;
  statut: string;
  fichierId: string | null;
};

export type CreateMedicalVisitRequest = {
  employeeId: string;
  visitType: VisitType;
  motif?: string | null;
  dateVisite: string;
  medecin: string;
  resultatAptitude: AptitudeResult;
  restrictions?: string | null;
  prochaineEcheance: string;
  certificatFileId?: string | null;
};

export type CreateMedicalCertificateRequest = {
  employeeId: string;
  typeCertificat: string;
  dateEmission: string;
  dateExpiration: string;
  statut: string;
  fichierId?: string | null;
};

/** Self-service certificate submission — employeeId + status are resolved/forced server-side. */
export type SubmitMyCertificateRequest = {
  typeCertificat: string;
  dateEmission: string;
  dateExpiration: string;
  fichierId?: string | null;
};

/* -------- Visits -------- */

export function listVisits(session: AppSession, organizationId?: string) {
  const orgId = organizationId ?? session.workspace?.organizationId;
  if (!orgId) throw new Error("organizationId is required");
  const params = new URLSearchParams({ organizationId: orgId });
  return callKsm<MedicalVisitResponse[]>(
    `/api/v1/hrm/medical/visits?${params}`,
    {},
    { session },
  );
}

export function listVisitsByEmployee(employeeId: string, session: AppSession) {
  return callKsm<MedicalVisitResponse[]>(
    `/api/v1/hrm/medical/employees/${employeeId}/visits`,
    {},
    { session },
  );
}

export function getVisit(id: string, session: AppSession) {
  return callKsm<MedicalVisitResponse>(`/api/v1/hrm/medical/visits/${id}`, {}, { session });
}

export function createVisit(body: CreateMedicalVisitRequest, session: AppSession) {
  return callKsm<MedicalVisitResponse>(
    "/api/v1/hrm/medical/visits",
    { method: "POST", body },
    { session },
  );
}

/* -------- Certificates -------- */

export function listCertificates(session: AppSession, organizationId?: string) {
  const orgId = organizationId ?? session.workspace?.organizationId;
  if (!orgId) throw new Error("organizationId is required");
  const params = new URLSearchParams({ organizationId: orgId });
  return callKsm<MedicalCertificateResponse[]>(
    `/api/v1/hrm/medical/certificates?${params}`,
    {},
    { session },
  );
}

export function listCertificatesByEmployee(employeeId: string, session: AppSession) {
  return callKsm<MedicalCertificateResponse[]>(
    `/api/v1/hrm/medical/employees/${employeeId}/certificates`,
    {},
    { session },
  );
}

export function getCertificate(id: string, session: AppSession) {
  return callKsm<MedicalCertificateResponse>(
    `/api/v1/hrm/medical/certificates/${id}`,
    {},
    { session },
  );
}

export function createCertificate(
  body: CreateMedicalCertificateRequest,
  session: AppSession,
) {
  return callKsm<MedicalCertificateResponse>(
    "/api/v1/hrm/medical/certificates",
    { method: "POST", body },
    { session },
  );
}

/** Self-service: the current employee files their own certificate (lands as SOUMIS). */
export function submitMyCertificate(
  body: SubmitMyCertificateRequest,
  session: AppSession,
) {
  return callKsm<MedicalCertificateResponse>(
    "/api/v1/hrm/medical/me/certificates",
    { method: "POST", body },
    { session },
  );
}

/* -------- Convocations -------- */

export function listConvocations(session: AppSession, organizationId?: string) {
  const orgId = organizationId ?? session.workspace?.organizationId;
  if (!orgId) throw new Error("organizationId is required");
  const params = new URLSearchParams({ organizationId: orgId });
  return callKsm<MedicalConvocationResponse[]>(
    `/api/v1/hrm/medical/convocations?${params}`,
    {},
    { session },
  );
}

export function createConvocation(body: CreateMedicalConvocationRequest, session: AppSession) {
  return callKsm<MedicalConvocationResponse>(
    "/api/v1/hrm/medical/convocations",
    { method: "POST", body },
    { session },
  );
}

export function honorConvocation(id: string, session: AppSession) {
  return callKsm<MedicalConvocationResponse>(
    `/api/v1/hrm/medical/convocations/${id}/honor`,
    { method: "POST" },
    { session },
  );
}

export function cancelConvocation(id: string, session: AppSession) {
  return callKsm<MedicalConvocationResponse>(
    `/api/v1/hrm/medical/convocations/${id}/cancel`,
    { method: "POST" },
    { session },
  );
}

/* -------- Fitness (HR-safe conclusion) -------- */

export function listFitness(session: AppSession, organizationId?: string) {
  const orgId = organizationId ?? session.workspace?.organizationId;
  if (!orgId) throw new Error("organizationId is required");
  const params = new URLSearchParams({ organizationId: orgId });
  return callKsm<MedicalFitnessResponse[]>(
    `/api/v1/hrm/medical/fitness?${params}`,
    {},
    { session },
  );
}
