import Handlebars from 'handlebars';

interface TemplateData {
  [key: string]: unknown;
}

const templates: Record<string, string> = {
  'application-submitted-shelter': `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>New Adoption Application</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2>🐾 New Adoption Application</h2>
  <p>Hi {{shelterName}},</p>
  <p><strong>{{adopterName}}</strong> has submitted an adoption application for <strong>{{petName}}</strong>.</p>
  <p>Log in to your shelter dashboard to review the application and respond.</p>
  <a href="{{dashboardUrl}}/applications/{{applicationId}}"
     style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
    Review Application
  </a>
  <p style="color:#6b7280;font-size:12px;margin-top:32px;">PawPath · Connecting pets with loving homes</p>
</body>
</html>
`,

  'application-status-changed': `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Application Update</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2>🐾 Application Update</h2>
  <p>Hi {{adopterName}},</p>
  <p>Your adoption application for <strong>{{petName}}</strong> is now
    <strong style="text-transform:capitalize;">{{newStatus}}</strong>.</p>
  {{#if notes}}
  <blockquote style="border-left:3px solid #4f46e5;padding-left:16px;color:#374151;">
    <p>{{notes}}</p>
  </blockquote>
  {{/if}}
  <a href="{{dashboardUrl}}/my-applications"
     style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
    View My Applications
  </a>
  <p style="color:#6b7280;font-size:12px;margin-top:32px;">PawPath · Connecting pets with loving homes</p>
</body>
</html>
`,

  'shelter-approved': `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Shelter Approved</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2>🎉 Your shelter has been approved!</h2>
  <p>Hi {{ownerName}},</p>
  <p>Great news! <strong>{{shelterName}}</strong> has been approved on PawPath.
     You can now start listing pets and receiving adoption applications.</p>
  <a href="{{dashboardUrl}}/shelter/dashboard"
     style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
    Go to Dashboard
  </a>
  <p style="color:#6b7280;font-size:12px;margin-top:32px;">PawPath · Connecting pets with loving homes</p>
</body>
</html>
`,

  'appointment-scheduled': `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Meet & Greet Scheduled</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2>🐾 Meet & Greet Scheduled</h2>
  <p>Hi {{adopterName}},</p>
  <p>A meet-and-greet has been scheduled for your application to adopt
     <strong>{{petName}}</strong>.</p>
  <p><strong>Date &amp; Time:</strong> {{scheduledAt}}</p>
  {{#if notes}}
  <blockquote style="border-left:3px solid #4f46e5;padding-left:16px;color:#374151;">
    <p>{{notes}}</p>
  </blockquote>
  {{/if}}
  <p style="color:#6b7280;font-size:12px;margin-top:32px;">PawPath · Connecting pets with loving homes</p>
</body>
</html>
`,
};

const compiled: Record<string, Handlebars.TemplateDelegate> = {};

for (const [name, source] of Object.entries(templates)) {
  compiled[name] = Handlebars.compile(source);
}

export function renderEmailTemplate(
  templateName: string,
  data: TemplateData,
): string {
  const template = compiled[templateName];
  if (!template) {
    throw new Error(`Email template "${templateName}" not found`);
  }
  return template({
    ...data,
    dashboardUrl: process.env.APP_URL ?? 'https://pawpath.app',
  });
}

export const availableTemplates = Object.keys(templates);
