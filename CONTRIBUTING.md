# Contributing to mailsmith

Thanks for your interest! There are two ways to contribute:

- **Templates and themes**: see [docs/submit-a-template.md](docs/submit-a-template.md). No coding
  needed.
- **Code**: bug fixes, features from the [roadmap](docs/ROADMAP.md), translations.

## Setup

Requires Node.js ≥ 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev            # web app on http://localhost:5173
pnpm test           # unit tests (core + web)
pnpm validate       # templates/ and themes/
pnpm lint           # ESLint + Prettier
pnpm typecheck
pnpm build
pnpm -F web test:e2e  # Playwright E2E, desktop + mobile viewport
```

For E2E tests, install the browser once: `pnpm -F web exec playwright install chromium`.

## Project layout

- `packages/core`: pure TypeScript (no React, no DOM except the sanitizer): file formats, field
  types, the rendering pipeline. Public API exported from `src/index.ts` only.
- `apps/web`: Vite + React PWA. Features in `src/features/*`, IndexedDB access through
  repositories in `src/db`.
- `templates/`, `themes/`: shared files, also used as test fixtures.

[CLAUDE.md](CLAUDE.md) describes the architecture and conventions in detail.

## Conventions

- Code, comments, commits and docs in **English**. The UI is translated: add every new string to
  both `apps/web/src/i18n/en.json` and `fr.json` (a test checks they match).
- [Conventional Commits](https://www.conventionalcommits.org/): `feat(web): …`, `fix(core): …`,
  `docs: …`.
- TypeScript `strict`. Write tests for every `core` function before using it in the UI.
- Mobile first: touch targets ≥ 44px, check the layout on a phone viewport.
- Keep pull requests small, and make sure `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm build` pass. CI runs them, plus the E2E tests.

## Adding a field type

One file in each registry:

1. `packages/core/src/fields/<type>.ts`: schema, default value, `isEmpty`, `toHtml` (must escape
   user text), `toText`; register it in `fields/registry.ts`, with tests.
2. `apps/web/src/fields/<Type>Editor.tsx`: the form input; register it in `fields/registry.ts`.

## Translations

Copy `apps/web/src/i18n/en.json` to a new language file, translate the values, and register the
language in `apps/web/src/i18n/index.ts`.

## Reporting bugs

Open an issue with the steps to reproduce, your browser and device, and for paste problems the
email app (Outlook, Gmail, desktop or mobile). Never attach real emails with personal data.
