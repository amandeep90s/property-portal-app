import type { ContactMessage } from "@repo/contracts";

import { escapeHtml } from "../common/escape-html.js";

export function contactEmail(input: ContactMessage): { text: string; html: string } {
  const name = escapeHtml(input.name);
  const email = escapeHtml(input.email);
  const phone = input.phone ? escapeHtml(input.phone) : undefined;
  const message = escapeHtml(input.message).replace(/\r\n|\r|\n/g, "<br>");
  const text = [
    "Grihzo | Contact message",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    ...(input.phone ? [`Contact number: ${input.phone}`] : []),
    "",
    "Message:",
    input.message,
  ].join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New contact message</title></head>
<body style="margin:0;padding:0;background:#f7f6f0;color:#303747;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;overflow:hidden;">A new message was submitted through the contact form.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f7f6f0;"><tr><td align="center" style="padding:32px 16px;">
    <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
      <tr><td style="padding:0 0 20px;color:#283149;font-size:18px;font-weight:bold;">Grihzo</td></tr>
      <tr><td style="background:#ffffff;border:1px solid #e5e3da;border-radius:12px;padding:32px 24px;">
        <p style="margin:0 0 12px;color:#9a7b35;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">Contact form</p>
        <h1 style="margin:0 0 16px;font-size:26px;line-height:34px;color:#283149;">New message</h1>
        <p style="margin:0 0 24px;color:#696d78;font-size:14px;line-height:22px;">A visitor has sent a message to the team.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e5e3da;">
          <tr><td style="padding:16px 0 4px;color:#696d78;font-size:12px;font-weight:bold;">NAME</td></tr>
          <tr><td style="padding:0 0 12px;font-size:15px;line-height:22px;word-break:break-word;">${name}</td></tr>
          <tr><td style="padding:0 0 4px;color:#696d78;font-size:12px;font-weight:bold;">EMAIL</td></tr>
          <tr><td style="padding:0 0 16px;font-size:15px;line-height:22px;word-break:break-word;">${email}</td></tr>
          ${phone ? `<tr><td style="padding:0 0 4px;color:#696d78;font-size:12px;font-weight:bold;">CONTACT NUMBER</td></tr><tr><td style="padding:0 0 16px;font-size:15px;line-height:22px;word-break:break-word;">${phone}</td></tr>` : ""}
        </table>
        <div style="padding:20px;background:#f5f1e5;border:1px solid #e5e3da;border-radius:8px;font-size:15px;line-height:24px;word-break:break-word;"><strong>Message</strong><br><br>${message}</div>
      </td></tr>
      <tr><td style="padding:20px 0 0;color:#696d78;font-size:13px;">Grihzo &middot; Contact messages</td></tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr></table>
</body></html>`;
  return { text, html };
}
