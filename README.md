# mailsmith

[![CI](https://github.com/LePo0/mailsmith/actions/workflows/ci.yml/badge.svg)](https://github.com/LePo0/mailsmith/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Write the same kind of email every week? Make it a template once, then fill a form.**

mailsmith is an open-source, local-first web app (installable PWA) that turns reusable templates
into branded emails. Pick a template, fill the generated form, check the live preview, and copy the
email as rich HTML into Outlook or Gmail, on desktop or on your phone.

**[Try the demo →](https://lepo0.github.io/mailsmith/)** No account, no server: your data stays
in your browser.

![Filling the weekly report template and copying the email](docs/assets/demo.gif)

## Features

- **Forms from templates**: each template declares its fields (text, long text, list); mailsmith
  builds the form and remembers your last values.
- **Copy that pastes well**: rich HTML with inlined styles plus a plain-text version, made for
  Outlook and Gmail. Copy the subject separately, or open your email app.
- **Your brands**: colors, logo, font and signature, one brand per client or company, applied
  through themes (two built in, more can be imported).
- **Template editor**: fields, a Markdown + Handlebars body with highlighting, live preview.
- **Plain files**: templates are Markdown files, themes are `.theme.md` files. Import, export,
  share them, or back up everything as a `.zip`.
- **Works everywhere**: mobile-first layout, installable, works offline, English and French.

| Library                                      | Editor                                     | Mobile                                        |
| -------------------------------------------- | ------------------------------------------ | --------------------------------------------- |
| ![Template library](docs/assets/library.png) | ![Template editor](docs/assets/editor.png) | ![Compose on a phone](docs/assets/mobile.png) |

## A template is a Markdown file

```markdown
---
formatVersion: 1
name: Weekly client report
subject: 'Weekly report {{week}} – {{project}}'
fields:
  - { id: client, type: text, label: Client name }
  - { id: project, type: text }
  - { id: week, type: text }
  - { id: done, type: list, label: Done this week }
---

Hello {{client}},

**Done this week**
{{field "done"}}
```

See [docs/template-format.md](docs/template-format.md) and
[docs/theme-format.md](docs/theme-format.md). Shared templates live in [`templates/`](templates)
and themes in [`themes/`](themes): [submit yours](docs/submit-a-template.md)!

## Privacy

Everything is stored in your browser (IndexedDB). mailsmith has no backend, no analytics and no
account. Use **Library → Backup** to save your data to a file.

## Development

Requires Node.js ≥ 22 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev        # web app dev server
pnpm test       # unit tests
pnpm validate   # templates/ and themes/
pnpm lint       # ESLint + Prettier check
pnpm build
```

- `packages/core`: pure TypeScript: file formats, field types, rendering pipeline
- `apps/web`: Vite + React PWA
- `templates/`, `themes/`: community templates and themes
- `docs/`: roadmap and format docs

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](docs/ROADMAP.md).

## License

[MIT](LICENSE)
