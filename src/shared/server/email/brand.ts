import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";

import type { MailAttachment } from "@ksm/shared/server/email/mailer";

/** Content-ID used to reference the brand logo from email HTML (`src="cid:brand-logo"`). */
export const EMAIL_LOGO_CID = "brand-logo";

export type EmailBrand = {
  /** Product name shown next to the logo — localized, app-specific. */
  name: string;
  /** Reference for the HTML `<img src="cid:...">`. Undefined when no logo could be read. */
  logoCid?: string;
  /** The inline logo part to attach to the message, when available. */
  logoAttachment?: MailAttachment;
};

function brandName(locale: "fr" | "en"): string {
  // The running app decides the brand: the payroll build never mentions "HRM".
  if (process.env.NEXT_PUBLIC_APP_VARIANT === "paie") {
    return locale === "en" ? "KSM Payroll" : "KSM Paie";
  }
  return "KSM HRM";
}

/**
 * Resolves the brand (name + logo) for outgoing emails from the *running* app: the payroll
 * build yields "KSM Paie/Payroll" + the payroll logo, the HRM build "KSM HRM" + the HRM logo.
 * The logo is the app's own `public/icon-192.png`, attached inline (CID) because Gmail and most
 * clients block external/SVG/data-URI images.
 */
export async function resolveEmailBrand(locale: "fr" | "en" = "fr"): Promise<EmailBrand> {
  const name = brandName(locale);
  try {
    const file = path.join(process.cwd(), "public", "icon-192.png");
    const content = await fs.readFile(file);
    return {
      name,
      logoCid: EMAIL_LOGO_CID,
      logoAttachment: {
        filename: "logo.png",
        content,
        contentType: "image/png",
        cid: EMAIL_LOGO_CID,
      },
    };
  } catch {
    // No logo file at runtime — fall back to the text wordmark only.
    return { name };
  }
}
