# mailsmith

[![CI](https://github.com/LePo0/mailsmith/actions/workflows/ci.yml/badge.svg)](https://github.com/LePo0/mailsmith/actions/workflows/ci.yml)

Open-source, local-first web app (installable PWA) to generate emails from reusable templates.
Pick a template, fill the generated form, preview a branded email and copy it as rich HTML into
Outlook or Gmail. Templates and themes are plain files you can share.

> Status: early development — see [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Development

Requires Node.js ≥ 22 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev     # web app dev server
pnpm test    # all test suites
pnpm lint    # ESLint + Prettier check
pnpm build
```

## Repository layout

- `packages/core` — pure TypeScript: file formats, field types, rendering pipeline
- `apps/web` — Vite + React PWA
- `templates/`, `themes/` — community templates and themes
- `docs/` — roadmap and format docs

## License

[MIT](LICENSE)
