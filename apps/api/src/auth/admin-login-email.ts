import { escapeHtml } from "../common/escape-html.js";

export function adminLoginEmail(code: string, expiryMinutes: number): { text: string; html: string } {
  const safeCode = escapeHtml(code);
  const text = [
    "PunjabAcres | Administrator sign-in",
    "",
    `Your sign-in code: ${code}`,
    `This code expires in ${expiryMinutes} minutes and can be used once.`,
    "Never share this code. If you did not request it, ignore this email and protect your account.",
  ].join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Administrator sign-in code</title></head>
<body style="margin:0;padding:0;background:#f5f4ee;color:#192a22;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;overflow:hidden;">Your administrator sign-in code is ready.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4ee;"><tr><td align="center" style="padding:32px 16px;">
    <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
      <tr><td style="padding:0 0 20px;color:#234d37;font-size:18px;font-weight:bold;">PunjabAcres</td></tr>
      <tr><td style="background:#ffffff;border:1px solid #dfe7df;border-radius:12px;padding:32px 24px;">
        <p style="margin:0 0 12px;color:#536c5c;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">Account security</p>
        <h1 style="margin:0 0 16px;font-size:26px;line-height:34px;color:#192a22;">Your sign-in code</h1>
        <p style="margin:0 0 24px;font-size:16px;line-height:26px;">Enter this code to continue signing in to your administrator account.</p>
        <div style="padding:20px;background:#edf3ed;border:1px solid #dfe7df;border-radius:8px;text-align:center;color:#234d37;font-family:Courier New,monospace;font-size:30px;font-weight:bold;letter-spacing:6px;">${safeCode}</div>
        <p style="margin:20px 0 0;font-size:14px;line-height:22px;">This code expires in ${expiryMinutes} minutes and can be used once.</p>
        <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #dfe7df;color:#536c5c;font-size:14px;line-height:22px;">Never share this code. If you did not request it, ignore this email and protect your account.</p>
      </td></tr>
      <tr><td style="padding:20px 0 0;color:#536c5c;font-size:13px;">PunjabAcres &middot; Account security</td></tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr></table>
</body></html>`;
  return { text, html };
}
