import { EMAIL_TOKEN_TTL_MS } from "./auth.constants.js";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

export function verificationEmail(actionUrl: string): { text: string; html: string } {
  const safeUrl = escapeHtml(actionUrl);
  const expiryMinutes = EMAIL_TOKEN_TTL_MS / (60 * 1000);
  const text = [
    "Property Portal",
    "",
    "Verify your email address",
    "",
    "Confirm your email address to finish setting up your Property Portal account.",
    `Verify your email: ${actionUrl}`,
    "",
    `This link expires in ${expiryMinutes} minutes. If you did not create an account, you can ignore this email.`,
  ].join("\n");
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Verify your email address</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f2f5;color:#111b21;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">Confirm your email address to finish setting up your account.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0f2f5;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <!--[if mso]><table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:560px;">
          <tr>
            <td style="padding:0 0 20px;font-size:16px;line-height:24px;font-weight:700;color:#111b21;">Property Portal</td>
          </tr>
          <tr>
            <td style="padding:32px 24px;background-color:#ffffff;border:1px solid #e9edef;border-radius:10px;">
              <p style="margin:0 0 12px;font-size:13px;line-height:20px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#075e54;">Account verification</p>
              <h1 style="margin:0 0 16px;font-size:26px;line-height:34px;font-weight:700;color:#111b21;">Verify your email address</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:26px;color:#111b21;">Confirm your email address to finish setting up your Property Portal account.</p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="border-radius:8px;background-color:#075e54;">
                    <a href="${safeUrl}" style="display:inline-block;padding:13px 22px;color:#ffffff;font-size:16px;line-height:22px;font-weight:700;text-decoration:none;">Verify email address</a>
                  </td>
                </tr>
              </table>
              <!--[if mso]></td></tr></table><![endif]-->
              <p style="margin:24px 0 8px;font-size:14px;line-height:22px;color:#667781;">If the button does not work, copy and paste this link into your browser:</p>
              <p style="margin:0;font-size:14px;line-height:22px;word-break:break-all;"><a href="${safeUrl}" style="color:#075e54;text-decoration:underline;">${safeUrl}</a></p>
              <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #e9edef;font-size:14px;line-height:22px;color:#667781;">This link expires in ${expiryMinutes} minutes. If you did not create an account, you can ignore this email.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 0 0;font-size:13px;line-height:20px;color:#667781;">Property Portal &middot; Account security</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  return { text, html };
}
