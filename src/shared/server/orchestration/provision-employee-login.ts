import "server-only";

import type { AppSession } from "@ksm/shared/lib/types/auth";
import { logger } from "@ksm/shared/server/logger";
import { welcomeMail } from "@ksm/shared/server/email/templates";
import { sendNotification } from "@ksm/shared/server/ksm/modules/notifications";
import { assignRole, listRoles } from "@ksm/shared/server/ksm/modules/admin";
import { getEmployee } from "@ksm/shared/server/ksm/modules/employees";
import { generateTemporaryPassword, registerUser } from "@ksm/shared/server/ksm/modules/users";
import { deriveAuthUsername } from "@ksm/shared/server/orchestration/username";

export type ProvisionEmployeeLoginInput = {
  employeeId: string;
  email: string;
  sendWelcomeEmail?: boolean;
  locale?: "fr" | "en";
};

export type ProvisionEmployeeLoginResult = {
  userId: string;
  username: string;
  email: string;
  temporaryPassword: string;
  rolesAssigned: number;
  welcomeMailSent: boolean;
  welcomeMailProvider: string;
  warnings: string[];
};

/**
 * Create an auth login for an employee that already has a fiche HRM (and thus an actor)
 * but no account. Distinct from `createUserOrchestrated` (which also creates the actor)
 * and from `createEmployeeOrchestrated` (which chains fiche + account in one flow).
 *
 * Steps: fetch employee -> registerUser(actorId) -> assign EMPLOYEE role -> welcome email.
 */
export async function provisionEmployeeLoginOrchestrated(
  input: ProvisionEmployeeLoginInput,
  session: AppSession,
): Promise<ProvisionEmployeeLoginResult> {
  const email = input.email.trim();
  if (!email) throw new Error("email is required");

  const employee = await getEmployee(input.employeeId, session);
  if (!employee.actorId) {
    throw new Error("Employee has no actor id — cannot provision a login.");
  }

  const warnings: string[] = [];
  const temporaryPassword = generateTemporaryPassword();

  const username = deriveAuthUsername(email, employee.actorId);
  const user = await registerUser(
    {
      actorId: employee.actorId,
      username,
      email,
      password: temporaryPassword,
      authProvider: "LOCAL",
      forcePasswordChange: true,
    },
    session,
  );
  logger.info(
    { userId: user.id, employeeId: employee.id, actorId: employee.actorId },
    "orchestration.employee_login_provisioned",
  );

  let rolesAssigned = 0;
  const orgId = session.workspace?.organizationId ?? employee.organizationId;
  if (orgId) {
    try {
      const roles = await listRoles(session);
      const employeeRole = roles.find((r) => r.code === "EMPLOYEE");
      if (employeeRole) {
        await assignRole(
          user.id,
          {
            roleId: employeeRole.id,
            scope: `ORGANIZATION:${orgId}`,
            scopeType: "ORGANIZATION",
            scopeId: orgId,
          },
          session,
        );
        rolesAssigned = 1;
      } else {
        warnings.push("EMPLOYEE role not found in tenant — login account created without role.");
      }
    } catch (cause) {
      logger.error(
        { userId: user.id, cause: String(cause) },
        "orchestration.employee_login_role_failed",
      );
      warnings.push(`Role assignment failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  } else {
    warnings.push("No organization in session or on employee — EMPLOYEE role not assigned.");
  }

  let welcomeMailSent = false;
  let welcomeMailProvider = "skipped";
  if (input.sendWelcomeEmail !== false) {
    const parts = (employee.actorDisplayName ?? "").trim().split(/\s+/);
    const firstName = parts[0] ?? "";
    const lastName = parts.slice(1).join(" ");
    const mail = welcomeMail({
      firstName,
      lastName,
      email,
      loginUsername: username,
      matricule: employee.matricule,
      temporaryPassword,
      organizationName: session.workspace?.organizationName ?? "KSM HRM",
      locale: input.locale ?? "fr",
    });
    try {
      await sendNotification(
        {
          recipientAddress: email,
          channel: "EMAIL",
          subject: mail.subject,
          body: mail.html,
          metadata: { application: "HRM" },
        },
        session,
      );
      welcomeMailSent = true;
      welcomeMailProvider = "ksm-notifications";
    } catch (cause) {
      welcomeMailSent = false;
      welcomeMailProvider = "ksm-notifications";
      warnings.push(`Welcome email failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  }

  return {
    userId: user.id,
    username,
    email,
    temporaryPassword,
    rolesAssigned,
    welcomeMailSent,
    welcomeMailProvider,
    warnings,
  };
}
