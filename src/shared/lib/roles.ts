/**
 * Role registry — single source of truth for the role-partitioned frontend.
 *
 * Business rule (per tenant): exactly ONE account per privileged role, and many
 * EMPLOYEE accounts. A user therefore carries a single role, which becomes the
 * prefix of every page they can reach (e.g. `/employee/leaves`, `/hr-admin/...`).
 *
 * KSM emits role *codes* (e.g. `HR_DIRECTOR`). The frontend maps each code to a
 * URL *slug* that names the role's dedicated route tree under `(app)`.
 *
 * This module is intentionally free of React/icons so it can be imported from
 * both server components (layout redirects) and client components (AppLink).
 */

export type RoleSlug =
  | "admin"
  | "hr-admin"
  | "payroll-manager"
  | "employee"
  | "manager"
  // Dormant: out of the canonical 3-role set. No KSM role code maps here anymore,
  // so these workspaces are unreachable. Kept in the union (and in sidebar.ts) only
  // until their route trees are physically removed in a later cleanup.
  | "doctor"
  | "controller";

/**
 * KSM role code → frontend URL slug.
 *
 * CANONICAL SET — the business uses exactly three operational roles plus the
 * organisation's super admin:
 *   • EMPLOYEE        → employee         (self-service ; accounts created by the AdminRH)
 *   • HR_ADMIN        → hr-admin         ("AdminRH")
 *   • PAYROLL_MANAGER → payroll-manager  ("Gestionnaire de paie")
 *   • SUPER_ADMIN     → admin            (super admin of the organisation)
 *
 * `PAYROLL_ADMIN` / `PAYROLL_EMPLOYEE` are the standalone-payroll variants of the
 * Payroll-manager / Employee workspaces (same roles, payroll-only tenants) — they
 * do NOT introduce a new workspace.
 *
 * Any other historical code (HR_DIRECTOR, HR_MANAGER, MANAGER, RECRUITER,
 * HR_CONTROLLER, ACCOUNTANT, …) is intentionally NOT mapped: those functions are
 * out of scope and must not surface a workspace. A session carrying only such a
 * code falls back to permission inference below.
 */
export const ROLE_CODE_TO_SLUG: Record<string, RoleSlug> = {
  SUPER_ADMIN: "admin",
  ORGANIZATION_ADMIN: "admin",
  OWNER: "admin",
  HR_ADMIN: "hr-admin",
  PAYROLL_MANAGER: "payroll-manager",
  PAYROLL_ADMIN: "payroll-manager",
  OCCUPATIONAL_DOCTOR: "doctor",
  EMPLOYEE: "employee",
  PAYROLL_EMPLOYEE: "employee",
  MANAGER: "manager",
};

/**
 * "Comptes de gestion" — the privileged, NON-employee functions the super admin
 * provisions and whose credentials they transmit manually (AdminRH, Gestionnaire
 * de paie). Each is single-holder per organisation (see `exclusive-roles.ts`).
 *
 * Single source of truth, importable from both client and server (this module is
 * framework-free). `EXCLUSIVE_FUNCTION_CODES` in the server-only `exclusive-roles`
 * module derives from this list.
 *
 * Note: the EMPLOYEE role is excluded (employees are created by the AdminRH, not
 * here), and SUPER_ADMIN is excluded (org owner, self-assigned at bootstrap).
 */
export const MANAGEMENT_FUNCTION_CODES = [
  "HR_ADMIN",
  "HR_DIRECTOR",
  "ACCOUNTANT",
  "PAYROLL_MANAGER",
  "OCCUPATIONAL_DOCTOR",
  "MANAGER",
  "RECRUITER",
] as const;

/** Functions held by one account only. MANAGER and RECRUITER may have several holders. */
export const SINGLE_HOLDER_FUNCTION_CODES: readonly string[] = [
  "HR_ADMIN",
  "HR_DIRECTOR",
  "ACCOUNTANT",
  "PAYROLL_MANAGER",
  "OCCUPATIONAL_DOCTOR",
];

export type ManagementFunctionCode = (typeof MANAGEMENT_FUNCTION_CODES)[number];

export function isManagementFunctionCode(code: string): code is ManagementFunctionCode {
  return (MANAGEMENT_FUNCTION_CODES as readonly string[]).includes(code);
}

/**
 * An "employee account" is a plain self-service account. Management and admin accounts (HR_ADMIN,
 * PAYROLL_MANAGER, OCCUPATIONAL_DOCTOR, SUPER_ADMIN…) are NOT employee accounts.
 *
 * Resolved via {@link roleSlug} — the same source the sidebar uses — because the session often
 * carries no role code (KSM leaves roleCodes empty for scoped-only users) and the role is inferred
 * from permissions instead. A management account's permissions resolve to a management slug, so it
 * is correctly excluded.
 *
 * This gates self-service password management: only employees may change their own password or run
 * the self-service reset. Management credentials are handled by the organisation's super admin.
 */
export function isEmployeeAccount(roleCodes: string[] | undefined, permissions: string[] | undefined): boolean {
  return roleSlug(roleCodes ?? [], permissions ?? []) === "employee";
}

/**
 * Whether the signed-in account may change its own password from within the app. The rule differs
 * by product build:
 *
 *  - **HRM**: employee accounts only. Management credentials (HR_ADMIN, OCCUPATIONAL_DOCTOR…) are
 *    reset by the organisation's super admin — see {@link isEmployeeAccount}.
 *  - **Paie**: there are no employee accounts. A **standalone-payroll** manager (a tenant with no
 *    HRM module, i.e. lacking `hrm:employee:read`) may change their own password. A payroll manager
 *    of an **HRM+Paie** organisation is provisioned by that org's admin and must contact them.
 *
 * The standalone signal (`!hrm:employee:read`) is the same one the payroll UI already uses to tell
 * standalone tenants from HRM+Paie tenants.
 */
export function canSelfServicePassword(
  roleCodes: string[] | undefined,
  permissions: string[] | undefined,
): boolean {
  if (process.env.NEXT_PUBLIC_APP_VARIANT === "paie") {
    return !(permissions ?? []).includes("hrm:employee:read");
  }
  return isEmployeeAccount(roleCodes, permissions);
}

/**
 * Roles whose dedicated `/{slug}/…` route tree has been built. Until a role is
 * listed here, AppLink/useAppRouter stay no-ops for it and its users keep the
 * legacy flat routes — so the migration can roll out one role at a time without
 * breaking the others.
 */
export const MIGRATED_ROLES: ReadonlySet<RoleSlug> = new Set<RoleSlug>([
  "employee",
  "hr-admin",
  "payroll-manager",
  "manager",
  "doctor",
  "controller",
  "admin",
]);

/** Least-privilege fallback when a session carries no recognised role. */
export const DEFAULT_ROLE_SLUG: RoleSlug = "employee";

/**
 * Resolve the active role slug from a list of KSM role codes. With one role per
 * account this is effectively `roles[0]`, but we scan defensively.
 *
 * If `roles` is empty (KSM's `discover-contexts` currently fails to populate
 * `UserOrganizationAccess.roleCodes` for users whose only org membership comes
 * from a `roles_core.user_role_assignment` — i.e. scoped-only users without a
 * business_actor_profile in the org), we infer the slug from the permissions
 * granted to the session. Each role template carries a permission set with
 * distinctive markers, listed below in *decreasing privilege* order so a user
 * with two overlapping role patterns is mapped to the more privileged one.
 *
 * Falls back to the least-privileged view (`employee`) when nothing matches.
 */
export function roleSlug(
  roles: readonly string[] | undefined | null,
  permissions?: readonly string[] | undefined | null,
): RoleSlug {
  for (const code of roles ?? []) {
    const slug = ROLE_CODE_TO_SLUG[code];
    if (slug) return slug;
  }
  return inferRoleSlugFromPermissions(permissions);
}

/**
 * Heuristic role inference based on the permission set. Each `match` is an
 * AND-list — every permission must be present (after stripping the scope
 * suffix) for the slug to apply. Ordered most-privileged → least-privileged.
 *
 * Exported for tests; production code goes through `roleSlug()`.
 */
export function inferRoleSlugFromPermissions(
  permissions: readonly string[] | undefined | null,
): RoleSlug {
  if (!permissions || permissions.length === 0) return DEFAULT_ROLE_SLUG;
  const owned = new Set(permissions.map((p) => p.split("#")[0] ?? p));
  const has = (...perms: string[]): boolean => perms.every((p) => owned.has(p));

  if (has("tenant:admin")) return "admin";
  if (has("hrm:employee:create")) return "hr-admin";
  if (has("hrm:payroll:run")) return "payroll-manager";
  if (has("hrm:leave:approve")) return "manager";
  if (has("hrm:medical:create")) return "doctor";
  return "employee";
}

/** True once the role's dedicated route tree exists. */
export function isMigratedRole(slug: RoleSlug): boolean {
  return MIGRATED_ROLES.has(slug);
}

/**
 * Privilege ordering (most → least). Drives the default landing workspace and
 * the order workspaces are listed in the switcher.
 */
const SLUG_PRIORITY: readonly RoleSlug[] = [
  "admin",
  "hr-admin",
  "payroll-manager",
  "manager",
  "controller",
  "doctor",
  "employee",
];

/**
 * All workspaces a user may enter. A single account can hold several roles —
 * a company employee may be assigned a management function (Payroll Manager,
 * …) and then switches between their Employee self-service space and
 * that function's space.
 *
 * The Employee space is offered ONLY when the account is actually an employee
 * (it carries the EMPLOYEE role). Dedicated, non-employee accounts (e.g. the HR
 * administrator) therefore get just their own space and no switcher.
 *
 * Returned most-privileged first; plain employees get a single-entry list.
 */
export function entitledSlugs(
  roles: readonly string[] | undefined | null,
  permissions?: readonly string[] | undefined | null,
): RoleSlug[] {
  const fromRoles = new Set<RoleSlug>();
  for (const code of roles ?? []) {
    const slug = ROLE_CODE_TO_SLUG[code];
    if (slug) fromRoles.add(slug);
  }
  if (fromRoles.size === 0) fromRoles.add(inferRoleSlugFromPermissions(permissions));

  // Migrated, switchable privileged spaces the user holds (employee excluded).
  const privileged = SLUG_PRIORITY.filter(
    (s) => s !== "employee" && fromRoles.has(s) && isMigratedRole(s),
  );
  // Cross-role payroll access: HR_ADMIN and ACCOUNTANT participate in the
  // payroll validation/approval workflow and need the payroll-manager workspace.
  if (!fromRoles.has("payroll-manager") && hasPayrollWorkspaceAccess(permissions)) {
    fromRoles.add("payroll-manager");
    if (!privileged.includes("payroll-manager")) privileged.push("payroll-manager");
  }
  // The employee self-service space when the account is an employee, OR when the
  // account holds an operational HRM role (manager, hr-admin, doctor, controller,
  // payroll-manager) — a salaried user always needs their own self-service space.
  const result = [...privileged];
  const hasOperationalRole = privileged.some((s) => s !== "admin");
  if (fromRoles.has("employee") || hasOperationalRole) result.push("employee");
  if (result.length > 0) return result;

  // Non-migrated single role keeps its legacy flat experience.
  return SLUG_PRIORITY.filter((s) => fromRoles.has(s));
}

/** The default (highest-privilege) workspace slug for a user. */
export function defaultSlug(
  roles: readonly string[] | undefined | null,
  permissions?: readonly string[] | undefined | null,
): RoleSlug {
  return entitledSlugs(roles, permissions)[0] ?? DEFAULT_ROLE_SLUG;
}

/**
 * The active workspace, derived from the current (locale-stripped) pathname's
 * first segment, bounded to the user's entitlements. Falls back to the default
 * workspace when the path isn't inside a known, entitled namespace.
 */
export function activeSlugFromPath(
  pathname: string,
  entitled: readonly RoleSlug[],
): RoleSlug {
  const seg = pathname.split("/").filter(Boolean)[0] as RoleSlug | undefined;
  if (seg && entitled.includes(seg)) return seg;
  return entitled[0] ?? DEFAULT_ROLE_SLUG;
}

/**
 * Whether the session may access the Payroll workspace regardless of its
 * primary role slug. The payroll workflow requires HR_ADMIN (validate) and
 * ACCOUNTANT (approve) to act on payroll runs — they are not payroll-managers
 * but need access to the payroll app's route tree. ACCOUNTANT is recognised
 * by `accounting:post` (the accounting write permission that characterises
 * the role) since it has no dedicated hrm:payroll:* permission yet.
 */
export function hasPayrollWorkspaceAccess(
  permissions: readonly string[] | undefined | null,
): boolean {
  if (!permissions || permissions.length === 0) return false;
  const owned = new Set(permissions.map((p) => p.split("#")[0] ?? p));
  return (
    owned.has("hrm:payroll:run") ||
    owned.has("hrm:payroll:validate") ||
    owned.has("accounting:post")
  );
}

/** The landing path for a user (their highest-privilege dashboard namespace). */
export function roleHomePath(
  roles: readonly string[] | undefined | null,
  permissions?: readonly string[] | undefined | null,
): string {
  const slug = defaultSlug(roles, permissions);
  return isMigratedRole(slug) ? `/${slug}/dashboard` : "/dashboard";
}
