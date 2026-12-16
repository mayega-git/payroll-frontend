/**
 * Dérive un username qui satisfait la validation de `RegisterUserRequest`
 * (auth-core): `^[A-Za-z0-9](?:[A-Za-z0-9._-]{1,30}[A-Za-z0-9])$`, 3-32 chars.
 * Le `@` d'une adresse email est rejeté par ce pattern, donc on ne peut pas
 * envoyer l'email tel quel comme username.
 */
export function deriveAuthUsername(email: string, actorId?: string): string {
  const local = (email.split("@")[0] ?? email).toLowerCase().replace(/[^a-z0-9._-]+/g, "");
  const suffix = (actorId ?? "").replace(/-/g, "").slice(0, 8);
  const base = local.length > 0 ? local : "user";
  let candidate = suffix ? `${base}-${suffix}` : base;
  if (candidate.length > 32) candidate = candidate.slice(0, 32);
  candidate = candidate.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  if (candidate.length < 3) candidate = (suffix ? `u-${suffix}` : "user").slice(0, 32);
  return candidate;
}
