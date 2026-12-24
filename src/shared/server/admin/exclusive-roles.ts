import "server-only";

import { SINGLE_HOLDER_FUNCTION_CODES } from "@ksm/shared/lib/roles";
import type { AppSession } from "@ksm/shared/lib/types/auth";
import * as adminApi from "@ksm/shared/server/ksm/modules/admin";
import type { AdministrationUser } from "@ksm/shared/server/ksm/modules/admin";

/**
 * Management functions ("comptes de gestion") that may be held by exactly ONE
 * account at a time. Per the canonical role model the organisation has a single
 * Administrateur des Ressources Humaines and a single Gestionnaire de paie — both non-employee accounts whose
 * credentials the super admin provisions and transmits manually.
 *
 * Plain employees and the SUPER_ADMIN account itself are excluded — the employee
 * role is not exclusive, and the super admin is the org owner (self-assigned at
 * bootstrap), not a function assigned from this screen.
 *
 * Single source of truth, shared by:
 *   - the role-assignments management screen (`/api/admin/role-assignments`)
 *   - the user-creation flow (`/api/admin/users`), which must refuse to assign a
 *     function role that is already held.
 */
export const EXCLUSIVE_FUNCTION_CODES: readonly string[] = SINGLE_HOLDER_FUNCTION_CODES;

export function isExclusiveFunctionCode(code: string): boolean {
  return EXCLUSIVE_FUNCTION_CODES.includes(code);
}

export type RoleHolder = {
  userId: string;
  username: string;
  email: string;
  assignmentId: string;
};

/**
 * Scan every tenant account for assignments of the given role ids. There is no
 * KSM endpoint to list holders by role, so we fan out over the user list. The
 * function set is small and held by few people, so the result map stays tiny.
 */
export async function holdersByRole(
  users: AdministrationUser[],
  roleIds: Set<string>,
  session: AppSession,
): Promise<Map<string, RoleHolder[]>> {
  const byRole = new Map<string, RoleHolder[]>();
  if (roleIds.size === 0) return byRole;
  const perUser = await Promise.all(
    users.map(async (u) => {
      try {
        const assignments = await adminApi.listUserRoles(u.id, session);
        return { user: u, assignments };
      } catch {
        return { user: u, assignments: [] };
      }
    }),
  );
  for (const { user, assignments } of perUser) {
    for (const a of assignments) {
      if (!roleIds.has(a.roleId)) continue;
      const list = byRole.get(a.roleId) ?? [];
      list.push({
        userId: user.id,
        username: user.username,
        email: user.email,
        assignmentId: a.id,
      });
      byRole.set(a.roleId, list);
    }
  }
  return byRole;
}
