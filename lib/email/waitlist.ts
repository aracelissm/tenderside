/**
 * Waitlist confirmation email — dark + gold TenderSide branding.
 *
 * Sends via Resend REST API (no SDK dependency).
 * Never log email addresses or names (CLAUDE.md §4.3).
 */

const BG = "#0B0B0D";
const GOLD = "#D4AF37";
const GOLD_SOFT = "#E7C97A";
const CHAMPAGNE = "#F1E4C6";
const CHAMPAGNE_MUTED = "#B8B2A6";
const MUTED = "#8C8577";
const SURFACE = "#141414";
const BORDER = "rgba(212, 175, 55, 0.22)";

export type SendWaitlistConfirmationResult =
  | { ok: true; skipped?: boolean }
  | { ok: false; error: string };

function appBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://tenderside.com";
  return raw.replace(/\/$/, "");
}

/**
 * Official TenderSide mark (symbol only, square).
 * Served from /public/logos/Tenderside-Logo.png → absolute URL for email clients.
 * Sized ~72px in the template (within the 64–80px email range for symbols).
 */
const LOGO_PATH = "/logos/Tenderside-Logo.png";
/** Display width/height for the square symbol mark in the email header. */
const LOGO_PX = 72;

function logoUrl(): string {
  return `${appBaseUrl()}${LOGO_PATH}`;
}

function fromAddress(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Tenderside <hello@tenderside.com>"
  );
}

/**
 * Premium HTML confirmation for waitlist signup.
 * Table-based layout for broad email-client support.
 */
export function buildWaitlistConfirmationHtml(opts?: {
  firstName?: string;
}): string {
  const greeting = opts?.firstName?.trim()
    ? `Welcome, ${escapeHtml(opts.firstName.trim())}.`
    : "You’re on the list.";

  const logo = logoUrl();
  const site = appBaseUrl();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>You’re on the TenderSide list</title>
</head>
<body style="margin:0;padding:0;background:${BG};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    You’re on the early list. We’ll write when access opens.
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG};">
    <tr>
      <td align="center" style="padding:48px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:${SURFACE};border:1px solid ${BORDER};border-radius:16px;">
          <tr>
            <td align="center" style="padding:40px 36px 24px;">
              <!-- Logo: official symbol, centered, ${LOGO_PX}px (email-safe 64–80px) -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
                <tr>
                  <td align="center" style="text-align:center;">
                    <a href="${site}" style="text-decoration:none;border:0;outline:none;" target="_blank">
                      <img
                        src="${logo}"
                        width="${LOGO_PX}"
                        height="${LOGO_PX}"
                        alt="Tenderside"
                        style="display:block;margin:0 auto;width:${LOGO_PX}px;height:${LOGO_PX}px;max-width:${LOGO_PX}px;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;"
                      />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:18px;text-align:center;">
                    <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.2;letter-spacing:0.06em;color:${GOLD};">
                      Tenderside<span style="color:${GOLD_SOFT};">.</span>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 36px 8px;">
              <div style="height:1px;background:linear-gradient(90deg,transparent,${GOLD},transparent);opacity:0.55;"></div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 36px 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
              <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.25;color:${CHAMPAGNE};">
                ${greeting}
              </h1>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:${CHAMPAGNE_MUTED};">
                Thank you for joining as a Founding Member. You’re among the first
                people we’ll invite when early access opens.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:${CHAMPAGNE_MUTED};">
                TenderSide helps the people who love you understand how you work —
                through a calm, guided conversation that becomes a living personal manual.
              </p>
              <p style="margin:0 0 28px;font-size:16px;line-height:1.65;color:${CHAMPAGNE_MUTED};">
                No spam. No noise. We’ll write only when it matters.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 8px;">
                <tr>
                  <td align="center" style="border-radius:999px;background:${GOLD};">
                    <a
                      href="${site}"
                      style="display:inline-block;padding:14px 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:${BG};text-decoration:none;border-radius:999px;"
                    >
                      Visit Tenderside
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 36px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
              <p style="margin:0;font-size:13px;line-height:1.55;color:${MUTED};text-align:center;">
                With care,<br />
                <span style="color:${GOLD};">The TenderSide team</span>
              </p>
              <p style="margin:20px 0 0;font-size:11px;line-height:1.5;color:${MUTED};text-align:center;opacity:0.85;">
                You’re receiving this because you joined the waitlist at
                <a href="${site}" style="color:${GOLD_SOFT};text-decoration:none;">tenderside.com</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWaitlistConfirmationText(opts?: {
  firstName?: string;
}): string {
  const greeting = opts?.firstName?.trim()
    ? `Welcome, ${opts.firstName.trim()}.`
    : "You’re on the list.";

  return [
    greeting,
    "",
    "Thank you for joining as a Founding Member. You’re among the first people we’ll invite when early access opens.",
    "",
    "TenderSide helps the people who love you understand how you work — through a calm, guided conversation that becomes a living personal manual.",
    "",
    "No spam. No noise. We’ll write only when it matters.",
    "",
    `Visit: ${appBaseUrl()}`,
    "",
    "With care,",
    "The TenderSide team",
  ].join("\n");
}

/**
 * Send the waitlist confirmation via Resend.
 * Skips cleanly when RESEND_API_KEY is unset (local / demo).
 */
export async function sendWaitlistConfirmation(
  email: string,
  firstName?: string
): Promise<SendWaitlistConfirmationResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    console.info("[email/waitlist] confirmation_skipped mode=no_api_key");
    return { ok: true, skipped: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [email],
        subject: "You’re on the TenderSide list",
        html: buildWaitlistConfirmationHtml({ firstName }),
        text: buildWaitlistConfirmationText({ firstName }),
      }),
    });

    if (!res.ok) {
      // Never log body (may contain PII). Status only.
      console.error("[email/waitlist] send_failed status=%s", res.status);
      return { ok: false, error: "send_failed" };
    }

    console.info("[email/waitlist] confirmation_sent");
    return { ok: true };
  } catch {
    console.error("[email/waitlist] send_error");
    return { ok: false, error: "send_error" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
