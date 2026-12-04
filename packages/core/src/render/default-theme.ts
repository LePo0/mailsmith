import { formatIssues } from '../format/issues';
import type { Theme } from '../format/schemas';
import { parseTheme } from '../format/theme';

/**
 * Built-in "Minimal" theme, used when no other theme is selected. Table-based and
 * inline-styled after `inlineCss`, for email clients. Same content as
 * `themes/minimal.theme.md` (checked by a test).
 */
export const DEFAULT_THEME_SOURCE = `---
formatVersion: 1
name: Minimal
description: Clean layout with a colored top border and an optional logo.
tokens:
  primary: { type: color, label: Primary color, default: "#1f2937" }
  accent: { type: color, label: Link color, default: "#2563eb" }
  logo: { type: image, label: Logo }
  font: { type: font, label: Font, default: "Arial, Helvetica, sans-serif" }
---
<style>
  p { margin: 0 0 12px 0; }
  ul, ol { margin: 0 0 12px 0; padding-left: 24px; }
  li { margin: 0 0 4px 0; }
  a { color: {{brand.accent}}; }
  h1, h2, h3 { color: {{brand.primary}}; margin: 16px 0 8px 0; }
  p, li, td, h1, h2, h3 { font-family: {{brand.font}}; }
</style>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
  <tr>
    <td style="padding: 0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 600px; border-top: 4px solid {{brand.primary}};">
        {{#if brand.logo}}
        <tr>
          <td style="padding: 20px 24px 0 24px;"><img src="{{brand.logo}}" alt="" height="40" style="display: block; height: 40px; border: 0;"></td>
        </tr>
        {{/if}}
        <tr>
          <td style="padding: 20px 24px; font-size: 15px; line-height: 1.5; color: #1f2937;">
{{{content}}}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
`;

function load(): Theme {
  const result = parseTheme(DEFAULT_THEME_SOURCE);
  if (!result.ok) throw new Error(`Invalid built-in theme:\n${formatIssues(result.issues)}`);
  return result.value;
}

export const DEFAULT_THEME: Theme = load();
