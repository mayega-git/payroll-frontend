import "server-only";

import { clientEnv } from "@ksm/shared/env";

/** Brand lockup for the email header/footer. `logoCid` references an inline (CID) image part. */
export type EmailBrandRef = { name: string; logoCid?: string };
const DEFAULT_BRAND: EmailBrandRef = { name: "KSM HRM" };

export type WelcomeMailInput = {
  firstName: string;
  lastName: string;
  /** Adresse personnelle de l'employé — sert d'adresse de récupération, pas d'identifiant de login. */
  email: string;
  /** Nom d'utilisateur de login (auth-core). Login canonique = `${loginUsername}@yowyob.com`. */
  loginUsername: string;
  matricule: string;
  temporaryPassword?: string;
  organizationName: string;
  locale?: "fr" | "en";
};

export function welcomeMail(input: WelcomeMailInput): { subject: string; html: string; text: string } {
  const locale = input.locale ?? "fr";
  const appUrl = clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const loginUrl = `${appUrl}/${locale}/login`;
  const fullName = `${input.firstName} ${input.lastName}`.trim();

  if (locale === "en") {
    return {
      subject: `Welcome to ${input.organizationName} · your KSM HRM account`,
      text: enText({ ...input, fullName, loginUrl }),
      html: enHtml({ ...input, fullName, loginUrl }),
    };
  }
  return {
    subject: `Bienvenue chez ${input.organizationName} · votre compte KSM HRM`,
    text: frText({ ...input, fullName, loginUrl }),
    html: frHtml({ ...input, fullName, loginUrl }),
  };
}

type Ctx = WelcomeMailInput & { fullName: string; loginUrl: string };

function frText(c: Ctx): string {
  return [
    `Bonjour ${c.firstName},`,
    ``,
    `Votre compte KSM HRM a été créé pour ${c.organizationName}.`,
    `Matricule : ${c.matricule}`,
    ``,
    `Identifiants de connexion :`,
    `  Nom d'utilisateur : ${c.loginUsername}`,
    `  Email de connexion : ${c.loginUsername}@yowyob.com`,
    c.temporaryPassword
      ? `  Mot de passe temporaire : ${c.temporaryPassword}`
      : `  Mot de passe : sera communiqué par votre administrateur système.`,
    ``,
    `Adresse de récupération : ${c.email}`,
    `Lien de connexion : ${c.loginUrl}`,
    ``,
    c.temporaryPassword
      ? `Pour des raisons de sécurité, ce mot de passe est temporaire.\nÀ votre première connexion, l'application vous demandera de le remplacer\npar un mot de passe personnel.`
      : `Votre compte sera activé prochainement par votre administrateur système.`,
    ``,
    `Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.`,
    ``,
    `— L'équipe KSM HRM`,
  ].join("\n");
}

function enText(c: Ctx): string {
  return [
    `Hi ${c.firstName},`,
    ``,
    `Your KSM HRM account has been created for ${c.organizationName}.`,
    `Employee ID: ${c.matricule}`,
    ``,
    `Sign-in credentials:`,
    `  Username   : ${c.loginUsername}`,
    `  Login email: ${c.loginUsername}@yowyob.com`,
    c.temporaryPassword
      ? `  Temp pwd   : ${c.temporaryPassword}`
      : `  Password   : will be shared by your system administrator.`,
    ``,
    `Recovery email: ${c.email}`,
    `Sign-in link: ${c.loginUrl}`,
    ``,
    c.temporaryPassword
      ? `For security reasons, this password is temporary.\nOn your first sign-in, you will be prompted to replace it with\na personal password.`
      : `Your account will be activated soon by your system administrator.`,
    ``,
    `If you did not request this, please ignore this message.`,
    ``,
    `— KSM HRM team`,
  ].join("\n");
}

function frHtml(c: Ctx): string {
  return shell(
    "Bienvenue sur KSM HRM",
    `
    <p style="margin:0 0 18px 0;">Bonjour <b>${escape(c.fullName)}</b>,</p>
    <p style="margin:0 0 18px 0;">
      Votre compte <b>KSM HRM</b> a été créé pour <b>${escape(c.organizationName)}</b>.
      <br/>Matricule&nbsp;: <b style="font-family:monospace">${escape(c.matricule)}</b>
    </p>
    <p style="margin:0 0 8px 0;">Vos identifiants de connexion&nbsp;:</p>
    <table cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;font:13px/1.4 ui-sans-serif,system-ui;">
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Nom d'utilisateur</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.loginUsername)}</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Email de connexion</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.loginUsername)}@yowyob.com</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">${c.temporaryPassword ? "Mot de passe temporaire" : "Mot de passe"}</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.temporaryPassword ?? "à communiquer par l'administrateur")}</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Adresse de récupération</td>
          <td style="padding:4px 0;font-family:monospace">${escape(c.email)}</td></tr>
    </table>
    <p style="margin:0 0 22px 0;">
      <a href="${escape(c.loginUrl)}"
         style="display:inline-block;padding:11px 18px;background:#F97316;color:#fff;
                text-decoration:none;border-radius:10px;font-weight:700;">
        Se connecter à KSM HRM
      </a>
    </p>
    <p style="margin:0 0 18px 0;color:#6B7280;font-size:12.5px;">
      Pour des raisons de sécurité, ce mot de passe est temporaire. À votre première connexion,
      l'application vous demandera de le remplacer par un mot de passe personnel.
    </p>
    <p style="margin:0;color:#9CA3AF;font-size:11.5px;">
      Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.
    </p>
    `,
  );
}

function enHtml(c: Ctx): string {
  return shell(
    "Welcome to KSM HRM",
    `
    <p style="margin:0 0 18px 0;">Hi <b>${escape(c.fullName)}</b>,</p>
    <p style="margin:0 0 18px 0;">
      Your <b>KSM HRM</b> account has been created for <b>${escape(c.organizationName)}</b>.
      <br/>Employee ID: <b style="font-family:monospace">${escape(c.matricule)}</b>
    </p>
    <p style="margin:0 0 8px 0;">Your sign-in credentials:</p>
    <table cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;font:13px/1.4 ui-sans-serif,system-ui;">
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Username</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.loginUsername)}</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Login email</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.loginUsername)}@yowyob.com</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">${c.temporaryPassword ? "Temp. password" : "Password"}</td>
          <td style="padding:4px 0;font-family:monospace"><b>${escape(c.temporaryPassword ?? "to be shared by administrator")}</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280">Recovery email</td>
          <td style="padding:4px 0;font-family:monospace">${escape(c.email)}</td></tr>
    </table>
    <p style="margin:0 0 22px 0;">
      <a href="${escape(c.loginUrl)}"
         style="display:inline-block;padding:11px 18px;background:#F97316;color:#fff;
                text-decoration:none;border-radius:10px;font-weight:700;">
        Sign in to KSM HRM
      </a>
    </p>
    <p style="margin:0 0 18px 0;color:#6B7280;font-size:12.5px;">
      For security reasons, this password is temporary. On your first sign-in, you will
      be prompted to replace it with a personal password.
    </p>
    <p style="margin:0;color:#9CA3AF;font-size:11.5px;">
      If you did not request this, please ignore this message.
    </p>
    `,
  );
}

function shell(title: string, body: string, brand: EmailBrandRef = DEFAULT_BRAND): string {
  const initial = brand.name.trim().split(/\s+/).pop()?.charAt(0)?.toUpperCase() || "K";
  const mark = brand.logoCid
    ? `<img src="cid:${brand.logoCid}" width="36" height="36" alt="${escape(brand.name)}"
             style="display:block;width:36px;height:36px;border-radius:8px;" />`
    : `<span style="display:inline-block;width:32px;height:32px;border-radius:8px;background:linear-gradient(135deg,#F97316,#EA580C);color:#fff;text-align:center;line-height:32px;font-weight:800;">${escape(initial)}</span>`;
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escape(title)}</title>
</head>
<body style="margin:0;padding:32px 16px;background:#F8FAFC;font:14px/1.5 ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1F2937;">
  <table cellpadding="0" cellspacing="0" align="center" style="max-width:560px;width:100%;background:#fff;border:1px solid #E5E7EB;border-radius:18px;box-shadow:0 4px 24px rgba(15,23,42,0.06);">
    <tr><td style="padding:26px 30px 0;">
      <div style="display:inline-flex;align-items:center;gap:10px;">
        ${mark}
        <span style="font-weight:800;font-size:16px;letter-spacing:-0.01em;">${escape(brand.name)}</span>
      </div>
    </td></tr>
    <tr><td style="padding:22px 30px 28px;">
      ${body}
    </td></tr>
  </table>
</body>
</html>`;
}

function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ============================== Payslip ============================== */

export type PayslipMailInput = {
  employeeName: string;
  matricule: string;
  periode: string; // "YYYY-MM"
  netToPay: string; // already formatted, e.g. "650 000"
  currency: string; // e.g. "XAF"
  organizationName: string;
  locale?: "fr" | "en";
  /** App brand (name + inline logo) for the header/footer. Defaults to KSM HRM text-only. */
  brand?: EmailBrandRef;
};

/**
 * Cover email for a single employee's payslip PDF — the actual document travels as an
 * attachment so it can be archived as-is. The body intentionally restates the period and
 * net amount so the recipient can verify the attachment matches before opening it.
 */
export function payslipMail(input: PayslipMailInput): { subject: string; html: string; text: string } {
  const locale = input.locale ?? "fr";
  const periodLabel = formatPeriod(input.periode, locale);
  const brandName = input.brand?.name ?? DEFAULT_BRAND.name;
  if (locale === "en") {
    return {
      subject: `Your payslip · ${periodLabel}`,
      text: payslipEnText({ ...input, periodLabel, brandName }),
      html: payslipEnHtml({ ...input, periodLabel, brandName }),
    };
  }
  return {
    subject: `Votre bulletin de paie · ${periodLabel}`,
    text: payslipFrText({ ...input, periodLabel, brandName }),
    html: payslipFrHtml({ ...input, periodLabel, brandName }),
  };
}

type PayslipCtx = PayslipMailInput & { periodLabel: string; brandName: string };

function payslipFrText(c: PayslipCtx): string {
  return [
    `Bonjour ${c.employeeName},`,
    ``,
    `Veuillez trouver ci-joint votre bulletin de paie pour la période ${c.periodLabel}.`,
    ``,
    `  Matricule    : ${c.matricule}`,
    `  Période      : ${c.periodLabel}`,
    `  Net à payer  : ${c.netToPay} ${c.currency}`,
    ``,
    `Le document PDF joint est signé électroniquement par ${c.organizationName}.`,
    `Pour toute question, contactez votre service Ressources humaines.`,
    ``,
    `— ${c.brandName}`,
  ].join("\n");
}

function payslipEnText(c: PayslipCtx): string {
  return [
    `Hello ${c.employeeName},`,
    ``,
    `Please find attached your payslip for ${c.periodLabel}.`,
    ``,
    `  Employee #   : ${c.matricule}`,
    `  Period       : ${c.periodLabel}`,
    `  Net to pay   : ${c.netToPay} ${c.currency}`,
    ``,
    `The attached PDF is digitally signed by ${c.organizationName}.`,
    `For any question, contact your HR department.`,
    ``,
    `— ${c.brandName}`,
  ].join("\n");
}

function payslipFrHtml(c: PayslipCtx): string {
  return shell(
    "Votre bulletin de paie",
    `
    <p style="margin:0 0 18px 0;">Bonjour <b>${escape(c.employeeName)}</b>,</p>
    <p style="margin:0 0 14px 0;">
      Veuillez trouver ci-joint votre bulletin de paie pour la période
      <b>${escape(c.periodLabel)}</b>.
    </p>
    ${payslipSummaryTable(c, "fr")}
    <p style="margin:18px 0 8px 0;color:#6B7280;font-size:12.5px;">
      Le document PDF joint est signé électroniquement par
      <b>${escape(c.organizationName)}</b>.
    </p>
    <p style="margin:0;color:#9CA3AF;font-size:11.5px;">
      Pour toute question, contactez votre service Ressources humaines.
    </p>
    `,
    c.brand,
  );
}

function payslipEnHtml(c: PayslipCtx): string {
  return shell(
    "Your payslip",
    `
    <p style="margin:0 0 18px 0;">Hello <b>${escape(c.employeeName)}</b>,</p>
    <p style="margin:0 0 14px 0;">
      Please find attached your payslip for <b>${escape(c.periodLabel)}</b>.
    </p>
    ${payslipSummaryTable(c, "en")}
    <p style="margin:18px 0 8px 0;color:#6B7280;font-size:12.5px;">
      The attached PDF is digitally signed by
      <b>${escape(c.organizationName)}</b>.
    </p>
    <p style="margin:0;color:#9CA3AF;font-size:11.5px;">
      For any question, contact your HR department.
    </p>
    `,
    c.brand,
  );
}

function payslipSummaryTable(c: PayslipCtx, locale: "fr" | "en"): string {
  const L = locale === "fr"
    ? { matricule: "Matricule", period: "Période", net: "Net à payer" }
    : { matricule: "Employee #", period: "Period", net: "Net to pay" };
  return `
    <table cellpadding="0" cellspacing="0" style="margin:8px 0 0 0;border-collapse:collapse;font:13px/1.4 ui-sans-serif,system-ui;">
      <tr><td style="padding:6px 14px 6px 0;color:#6B7280;">${L.matricule}</td>
          <td style="padding:6px 0;font-family:monospace"><b>${escape(c.matricule)}</b></td></tr>
      <tr><td style="padding:6px 14px 6px 0;color:#6B7280;">${L.period}</td>
          <td style="padding:6px 0;"><b>${escape(c.periodLabel)}</b></td></tr>
      <tr><td style="padding:10px 14px 6px 0;color:#6B7280;border-top:1px solid #E5E7EB;">${L.net}</td>
          <td style="padding:10px 0 6px 0;font-family:monospace;border-top:1px solid #E5E7EB;">
            <b style="font-size:15px;color:#1A150E;">${escape(c.netToPay)} ${escape(c.currency)}</b>
          </td></tr>
    </table>`;
}

function formatPeriod(periode: string, locale: "fr" | "en"): string {
  const parts = periode.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  if (!y || !m || m < 1 || m > 12) return periode;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString(locale === "fr" ? "fr-FR" : "en-US", {
    month: "long",
    year: "numeric",
  });
}

/* ============================== Training invitation ============================== */

export type TrainingInvitationInput = {
  employeeName: string;
  intitule: string;
  organisme?: string | null;
  lieu?: string | null;
  dateDebut?: string | null; // YYYY-MM-DD
  dateFin?: string | null;
  organizationName: string;
  locale?: "fr" | "en";
  /** App brand (name + inline logo) for the header. Defaults to KSM HRM text-only. */
  brand?: EmailBrandRef;
};

/** Notifies an employee that they are enrolled (required) in a training session. */
export function trainingInvitationMail(input: TrainingInvitationInput): {
  subject: string;
  html: string;
  text: string;
} {
  const locale = input.locale ?? "fr";
  const brandName = input.brand?.name ?? DEFAULT_BRAND.name;
  const when = trainingDates(input.dateDebut, input.dateFin, locale);
  if (locale === "en") {
    return {
      subject: `Training · ${input.intitule}`,
      text: trainingText({ ...input, when, brandName }, "en"),
      html: trainingHtml({ ...input, when, brandName }, "en"),
    };
  }
  return {
    subject: `Formation · ${input.intitule}`,
    text: trainingText({ ...input, when, brandName }, "fr"),
    html: trainingHtml({ ...input, when, brandName }, "fr"),
  };
}

type TrainingCtx = TrainingInvitationInput & { when: string; brandName: string };

function trainingText(c: TrainingCtx, locale: "fr" | "en"): string {
  if (locale === "en") {
    return [
      `Hello ${c.employeeName},`,
      ``,
      `You are enrolled in the following training, which you are required to attend:`,
      ``,
      `  Training : ${c.intitule}`,
      c.organisme ? `  Provider : ${c.organisme}` : ``,
      c.when ? `  Dates    : ${c.when}` : ``,
      c.lieu ? `  Location : ${c.lieu}` : ``,
      ``,
      `Organised by ${c.organizationName}.`,
      `For any question, contact your HR department.`,
      ``,
      `— ${c.brandName}`,
    ].filter((l) => l !== undefined).join("\n");
  }
  return [
    `Bonjour ${c.employeeName},`,
    ``,
    `Vous êtes inscrit(e) à la formation suivante, à laquelle votre participation est obligatoire :`,
    ``,
    `  Formation : ${c.intitule}`,
    c.organisme ? `  Organisme : ${c.organisme}` : ``,
    c.when ? `  Dates     : ${c.when}` : ``,
    c.lieu ? `  Lieu      : ${c.lieu}` : ``,
    ``,
    `Organisée par ${c.organizationName}.`,
    `Pour toute question, contactez votre service Ressources humaines.`,
    ``,
    `— ${c.brandName}`,
  ].join("\n");
}

function trainingHtml(c: TrainingCtx, locale: "fr" | "en"): string {
  const L = locale === "en"
    ? {
        title: "Training enrolment",
        hello: `Hello <b>${escape(c.employeeName)}</b>,`,
        intro: "You are enrolled in the following training, which you are <b>required to attend</b>:",
        provider: "Provider",
        dates: "Dates",
        location: "Location",
        by: `Organised by <b>${escape(c.organizationName)}</b>.`,
        contact: "For any question, contact your HR department.",
      }
    : {
        title: "Convocation à une formation",
        hello: `Bonjour <b>${escape(c.employeeName)}</b>,`,
        intro: "Vous êtes inscrit(e) à la formation suivante, à laquelle votre <b>participation est obligatoire</b>&nbsp;:",
        provider: "Organisme",
        dates: "Dates",
        location: "Lieu",
        by: `Organisée par <b>${escape(c.organizationName)}</b>.`,
        contact: "Pour toute question, contactez votre service Ressources humaines.",
      };
  const rows = [
    [locale === "en" ? "Training" : "Formation", escape(c.intitule)],
    c.organisme ? [L.provider, escape(c.organisme)] : null,
    c.when ? [L.dates, escape(c.when)] : null,
    c.lieu ? [L.location, escape(c.lieu)] : null,
  ].filter(Boolean) as [string, string][];
  const table = `
    <table cellpadding="0" cellspacing="0" style="margin:8px 0 0 0;border-collapse:collapse;font:13px/1.4 ui-sans-serif,system-ui;">
      ${rows
        .map(
          ([k, v]) => `<tr>
        <td style="padding:6px 14px 6px 0;color:#6B7280;white-space:nowrap;">${k}</td>
        <td style="padding:6px 0;"><b>${v}</b></td></tr>`,
        )
        .join("")}
    </table>`;
  return shell(
    L.title,
    `
    <p style="margin:0 0 18px 0;">${L.hello}</p>
    <p style="margin:0 0 8px 0;">${L.intro}</p>
    ${table}
    <p style="margin:18px 0 8px 0;color:#6B7280;font-size:12.5px;">${L.by}</p>
    <p style="margin:0;color:#9CA3AF;font-size:11.5px;">${L.contact}</p>
    `,
    c.brand,
  );
}

function trainingDates(debut?: string | null, fin?: string | null, locale: "fr" | "en" = "fr"): string {
  const fmt = (d: string) => {
    const parts = d.split("-").map(Number);
    if (parts.length < 3) return d;
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(
      locale === "en" ? "en-US" : "fr-FR",
      { day: "numeric", month: "long", year: "numeric" },
    );
  };
  if (debut && fin && debut !== fin) return `${fmt(debut)} → ${fmt(fin)}`;
  if (debut) return fmt(debut);
  if (fin) return fmt(fin);
  return "";
}
