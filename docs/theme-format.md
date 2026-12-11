# Theme format

A theme is the **email layout** (header, content area, footer). It uses the user's brand
(colors, logo, font) through **tokens**, and never contains content.

<!-- prettier-ignore -->
```markdown
---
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
  a { color: {{brand.accent}}; }
  p, li, td { font-family: {{brand.font}}; }
</style>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr>
    <td style="border-top: 4px solid {{brand.primary}}; padding: 20px 24px;">
      {{#if brand.logo}}<img src="{{brand.logo}}" alt="" height="40">{{/if}}
{{{content}}}
    </td>
  </tr>
</table>
```

## Frontmatter

| Key             | Required | Description                              |
| --------------- | -------- | ---------------------------------------- |
| `formatVersion` | yes      | Always `1` for now.                      |
| `name`          | yes      | Shown in the theme picker.               |
| `description`   | no       | One sentence.                            |
| `tokens`        | no       | Brand values the layout uses, see below. |

### Tokens

Each token is `name: { type, label?, default? }`, used in the body as `{{brand.name}}`.
The user's brand value with the same name wins; otherwise the `default` is used.

| Type    | Accepted values                                                                   |
| ------- | --------------------------------------------------------------------------------- |
| `color` | Hex color: `#1a73e8` or `#fff`                                                    |
| `image` | `https://` URL (recommended) or `data:image/…`                                    |
| `font`  | Font list with fallbacks, single quotes only: `Georgia, 'Times New Roman', serif` |
| `text`  | Any text (HTML-escaped)                                                           |

The brand page provides `primary`, `accent`, `logo` and `font`: use these names so your theme
picks up the user's brand. Values are checked by type: an invalid value falls back to the default.

## Body

The body is the HTML layout:

- `{{{content}}}` (three braces) is where the email content goes. It must appear **exactly once**.
- `{{brand.name}}` inserts a token; `{{#if brand.logo}}…{{/if}}` shows a part only when set.
- A token used but not declared in `tokens` is an error.

## Email-client rules

Email clients (Outlook especially) support only a small part of HTML and CSS:

- Use **tables** for layout (`role="presentation"`), not flexbox or grid.
- A `<style>` block is fine: styles are **inlined** into each element before copy, then the
  block is removed.
- Use web-safe fonts with fallbacks. Set colors with both `bgcolor` and `background-color` for
  backgrounds.
- Let the layout fill the width (`width="100%"`): a pasted email sits inside the reader's
  message area, and a fixed 600px table leaves empty space on wide screens and is shrunk to fit
  by some phone apps.
- Logos: a public `https://` image URL works everywhere; Gmail removes embedded `data:` images
  when pasting.

## Security rules

Themes are shared files, so they are checked on import (and in CI for `themes/`). A theme is
rejected if it contains:

- `<script>`, `<iframe>`, `<object>`, `<embed>`, forms, `<link>`, `<meta>`, `<base>`, `<svg>`…
- event handler attributes (`onclick=`, `onerror=`…) or `javascript:` URLs;
- CSS `expression()`, `@import` or `behavior:`;
- `{{{ }}}` for anything other than `content`, or Handlebars partials.

The final email is also sanitized (DOMPurify) before preview and copy.

## Checking a file

```bash
pnpm validate
```

In the app, **Themes → Import .theme.md** shows the errors with line numbers.
