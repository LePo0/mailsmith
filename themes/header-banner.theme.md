---
formatVersion: 1
name: Header banner
description: Colored banner with your logo, and a footer line in your accent color.
tokens:
  primary: { type: color, label: Banner color, default: "#1f2937" }
  accent: { type: color, label: Accent color, default: "#2563eb" }
  logo: { type: image, label: Logo }
  font: { type: font, label: Font, default: "Arial, Helvetica, sans-serif" }
---
<style>
  p { margin: 0 0 12px 0; }
  ul, ol { margin: 0 0 12px 0; padding-left: 24px; }
  li { margin: 0 0 4px 0; }
  a { color: {{brand.accent}}; }
  h1, h2, h3 { color: {{brand.primary}}; margin: 16px 0 8px 0; }
  strong { color: {{brand.primary}}; }
  p, li, td, h1, h2, h3 { font-family: {{brand.font}}; }
</style>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
  <tr>
    <td style="padding: 0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 600px; border: 1px solid #e5e7eb;">
        <tr>
          {{#if brand.logo}}
          <td bgcolor="{{brand.primary}}" style="background-color: {{brand.primary}}; padding: 20px 24px;"><img src="{{brand.logo}}" alt="" height="40" style="display: block; height: 40px; border: 0;"></td>
          {{else}}
          <td bgcolor="{{brand.primary}}" height="12" style="background-color: {{brand.primary}}; height: 12px; font-size: 0; line-height: 0;">&nbsp;</td>
          {{/if}}
        </tr>
        <tr>
          <td style="padding: 24px; font-size: 15px; line-height: 1.5; color: #1f2937;">
{{{content}}}
          </td>
        </tr>
        <tr>
          <td bgcolor="{{brand.accent}}" height="4" style="background-color: {{brand.accent}}; height: 4px; font-size: 0; line-height: 0;">&nbsp;</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
