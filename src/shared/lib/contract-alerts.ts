import type { ContractResponse } from "@ksm/shared/server/ksm/modules/employees";

export function addDays(dateStr: string, days: number): Date {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d;
}

export function isExpiringIn90Days(c: ContractResponse): boolean {
  if (!c.dateFin || c.status !== "ACTIVE") return false;
  if (c.type !== "CDD" && c.type !== "STAGE" && c.type !== "INTERIM") return false;
  const now = new Date();
  const end = new Date(c.dateFin);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + 90);
  return end >= now && end <= cutoff;
}

export function trialEndsThisMonth(c: ContractResponse): boolean {
  if (!c.periodeEssai || c.status !== "ACTIVE") return false;
  const trialEnd = addDays(c.dateDebut, c.periodeEssai);
  const now = new Date();
  return (
    trialEnd >= now &&
    trialEnd.getMonth() === now.getMonth() &&
    trialEnd.getFullYear() === now.getFullYear()
  );
}
