import "server-only";

import type { AppSession } from "@ksm/shared/lib/types/auth";
import { resolveEmailBrand } from "@ksm/shared/server/email/brand";
import { sendMail, type MailAttachment } from "@ksm/shared/server/email/mailer";
import { trainingInvitationMail } from "@ksm/shared/server/email/templates";
import { logger } from "@ksm/shared/server/logger";
import * as profileApi from "@ksm/shared/server/ksm/modules/employee-profile";
import * as trainingsApi from "@ksm/shared/server/ksm/modules/trainings";

export type CreateTrainingInput = trainingsApi.PlanTrainingRequest & {
  /** Employees to enrol as required participants; each is notified by email. */
  participantEmployeeIds?: string[];
};

export type ParticipantOutcome = {
  employeeId: string;
  enrolled: boolean;
  emailed: boolean;
  reason?: string;
};

/**
 * Creates a training, then enrols the given employees as required participants and emails each of
 * them an invitation. Enrolment and notification are best-effort per employee: a failure for one
 * (no email, mail error…) never blocks the training creation or the other participants.
 */
export async function createTrainingWithParticipants(
  input: CreateTrainingInput,
  session: AppSession,
): Promise<{ training: trainingsApi.TrainingResponse; participants: ParticipantOutcome[] }> {
  const { participantEmployeeIds = [], ...plan } = input;
  const training = await trainingsApi.planTraining(plan, session);

  const participants: ParticipantOutcome[] = [];
  if (participantEmployeeIds.length === 0) {
    return { training, participants };
  }

  const brand = await resolveEmailBrand("fr");
  const orgName = session.workspace?.organizationName ?? brand.name;
  const logoAttachments: MailAttachment[] = brand.logoAttachment ? [brand.logoAttachment] : [];

  for (const employeeId of participantEmployeeIds) {
    // 1. Enrol the employee (required participant).
    try {
      await trainingsApi.enrollEmployee(training.id, employeeId, session);
    } catch (cause) {
      logger.warn({ trainingId: training.id, employeeId, cause: String(cause) }, "training.enroll_failed");
      participants.push({ employeeId, enrolled: false, emailed: false, reason: "ENROLL_FAILED" });
      continue;
    }

    // 2. Resolve the recipient and send the invitation email.
    let email: string | null = null;
    let name = "";
    try {
      const profile = await profileApi.getEmployeeProfile(employeeId, session);
      email = (profile.actorEmail ?? "").trim() || null;
      name = (profile.actorDisplayName
        ?? `${profile.actorFirstName ?? ""} ${profile.actorLastName ?? ""}`.trim()) || "";
    } catch (cause) {
      logger.warn({ employeeId, cause: String(cause) }, "training.profile_lookup_failed");
    }

    if (!email) {
      participants.push({ employeeId, enrolled: true, emailed: false, reason: "NO_EMAIL" });
      continue;
    }

    const message = trainingInvitationMail({
      employeeName: name || email,
      intitule: training.intitule,
      organisme: training.organisme,
      lieu: training.lieu,
      dateDebut: training.dateDebut,
      dateFin: training.dateFin,
      organizationName: orgName,
      locale: "fr",
      brand: { name: brand.name, logoCid: brand.logoCid },
    });
    const result = await sendMail({
      to: email,
      subject: message.subject,
      text: message.text,
      html: message.html,
      attachments: logoAttachments,
    });
    participants.push({ employeeId, enrolled: true, emailed: result.ok, reason: result.ok ? undefined : result.error });
  }

  return { training, participants };
}
