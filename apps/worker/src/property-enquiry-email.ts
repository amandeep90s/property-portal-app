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
      default:
        return "&#39;";
    }
  });
}

export function propertyEnquiryEmail(listingTitle: string): { text: string; html: string } {
  const safeTitle = escapeHtml(listingTitle);
  const text = [
    "Grihzo | New property enquiry",
    "",
    `A new enquiry was submitted for your listing "${listingTitle}".`,
    "Sign in to your account to view and respond to leads.",
  ].join("\n");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New property enquiry</title></head>
<body style="margin:0;padding:0;background:#f7f6f0;color:#303747;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">A new enquiry is waiting for one of your property listings.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f6f0;">
    <tr><td align="center" style="padding:32px 16px;">
      <!--[if mso]><table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:560px;">
        <tr><td style="padding:0 0 20px;font-size:18px;line-height:24px;font-weight:700;color:#283149;">Grihzo</td></tr>
        <tr><td style="padding:32px 24px;background:#ffffff;border:1px solid #e5e3da;border-radius:12px;">
          <p style="margin:0 0 12px;font-size:12px;line-height:18px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#9a7b35;">Seller update</p>
          <h1 style="margin:0 0 14px;font-size:26px;line-height:34px;color:#283149;">New property enquiry</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#696d78;">Someone has enquired about your property listing.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5f1e5;border:1px solid #e5e3da;border-radius:8px;">
            <tr><td style="padding:16px 18px 5px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.8px;color:#696d78;">PROPERTY</td></tr>
            <tr><td style="padding:0 18px 18px;font-size:16px;line-height:24px;font-weight:700;color:#283149;">${safeTitle}</td></tr>
          </table>
          <p style="margin:24px 0 0;font-size:15px;line-height:24px;color:#303747;">Sign in to your Grihzo account to view the enquiry and respond to this lead.</p>
          <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #e5e3da;font-size:13px;line-height:20px;color:#696d78;">For your privacy, enquiry contact details and messages are available only in your account.</p>
        </td></tr>
        <tr><td style="padding:20px 0 0;font-size:13px;line-height:20px;color:#696d78;">Grihzo &middot; Property enquiries</td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
  return { text, html };
}
