# CLAUDE.md — mailsmith

Open-source, local-first web app (installable PWA on desktop and phones, no native app) to generate
emails from reusable templates.
A user picks a template, fills a generated form, gets a branded email preview, and copies it
as rich HTML into Outlook / Gmail. Templates and themes are plain files the community can share.

See `docs/ROADMAP.md` for the step-by-step plan. Always check which step is in progress before coding.

## Core concepts (keep them separate)

| Layer        | What it is                                            | Stored as                   | Shared? |
| ------------ | ----------------------------------------------------- | --------------------------- | ------- |
| **Template** | Content + fields (no styling)                         | `.md` with YAML frontmatter | yes     |
| **Theme**    | Email layout (header, sections, footer), uses tokens  | `.theme.md` / HTML + YAML   | yes     |
| **Brand**    | User's colors, logo, font, signature (one per client) | local only (IndexedDB)      | no      |

Final email = Template × values × Theme × Brand.

## Stack

- Monorepo: **pnpm workspaces**
- `packages/core`: pure TypeScript, **no React, no DOM-only APIs unless isolated** (must run in Vitest/Node)
  - `yaml` (frontmatter parsing — do NOT use gray-matter, it needs Buffer in the browser)
  - `handlebars` (variables, `#each`, `#if`)
  - `marked` (Markdown → HTML)
  - `zod` (validation of templates, themes, values)
  - `juice/client` (CSS inlining for email clients)
  - `dompurify` (sanitize final HTML)
- `apps/web`: Vite + React + TypeScript
  - Tailwind + shadcn/ui
  - Dexie (IndexedDB)
  - react-i18next (FR + EN from day one, no hardcoded UI strings)
  - vite-plugin-pwa
  - CodeMirror for the template body editor
- Tests: Vitest (core + web), Playwright later for E2E
- Lint/format: ESLint + Prettier

## Repository layout

```
mailsmith/
├─ packages/core/src/
│  ├─ format/      # parse/serialize .md frontmatter, zod schemas, formatVersion migrations
│  ├─ fields/      # field type registry (one file per type)
│  ├─ render/      # pipeline: fill → markdown → theme → inline → sanitize
│  ├─ backup/      # .zip backup of all data (createBackup / readBackup)
│  └─ index.ts     # public API only
├─ apps/web/src/
│  ├─ app/         # layout, routes, navigation
│  ├─ features/    # library, compose, editor, brand, themes
│  ├─ fields/      # React field editors, keyed by core field type
│  ├─ components/ui/  # shadcn components
│  ├─ db/          # Dexie schema + repositories
│  └─ i18n/        # fr.json, en.json
├─ templates/      # community templates (.md) — also used as test fixtures
├─ themes/         # community themes
└─ docs/
```

## Architecture rules

- **Data, not classes.** Templates, themes and brand are plain serializable objects.
  No class instances in state or storage.
- **Behavior lives in the field registry.** Each field type is one entry:
  ```ts
  interface FieldType<V> {
    type: string;
    schema: z.ZodType<V>; // value validation
    defaultValue: V;
    isEmpty(value: V, field): boolean; // "not filled in", for required fields
    block: boolean; // rendered as its own paragraph (e.g. lists)
    usesOptions?: boolean; // field definition has `options` (select)
    usesFields?: boolean; // field definition has sub-`fields` (repeat)
    checkField?(field): FieldDefinitionIssue[]; // extra definition checks (via checkFieldTypes)
    normalize?(value: V, field): V; // fix a stale value (e.g. removed option)
    format?(value: V, ctx): string; // text for {{id}} (dates, numbers); ctx = { field, locale }
    contextValue?(value: V, ctx, display): unknown; // body context value (repeat items)
    checkValue?(value: V, field): ValueIssue[]; // extra checks (required sub-fields)
    toHtml(value: V, ctx): string; // used by the {{field "id"}} helper, must escape user text
    toText(value: V, ctx): string; // plain-text version
  }
  ```
  `coerceValue(field, raw)` turns any stored value into a valid one (default when invalid);
  `validateValues` and the compose form use it, so stale drafts never break rendering.
  `repeat` fields hold an array of items (`{ subId: value }`) described by `fields`; sub-fields
  cannot be `repeat`. Blank items are ignored; required sub-fields are checked only in filled
  items (issue path `projects[0].name`). The body loops with `{{#each projects}}`. In the web
  registry, `group: true` editors are wrapped in a `<fieldset>`.
  A template's optional `locale` (default `DEFAULT_LOCALE`, `en-US`) formats dates and numbers.
  `core` holds the behavior above; `apps/web` holds a parallel registry of
  React editors keyed by `type`. Adding a field type = one file in each.
- **Rendering is a chain of pure functions**, each unit-tested:
  `parseTemplate(md) → validateValues(t, v) → fillBody(t, v) → markdownToHtml → applyTheme(html, theme, brand) → inlineCss → sanitize`
  Also produce a plain-text version (`fillBody` → strip markdown).
  `render(template, values, theme?, brand?, { partial? })` runs the whole chain and returns
  `{ ok, value: { subject, html, text } } | { ok: false, issues }` (no throw on bad input).
  `maxWidth` (px, clamped to `EMAIL_WIDTH`) wraps the themed email in a capped table
  (`withMaxWidth`); Compose sets it from the `emailWidth` preference (`useEmailWidth`, slider).
- **Every file format has `formatVersion`.** Parsing goes through a migration step;
  never break existing shared files.
- **Untrusted content.** Imported templates/themes are untrusted:
  - no JS, no `<script>`, no event handlers, no custom Handlebars helpers from files
  - triple-stash `{{{ }}}` allowed only for the `content` slot in themes
  - always DOMPurify before preview or copy
- **Email-client constraints** for themes: table-based layout, inline styles (juice),
  web-safe fonts with fallbacks, logo as public URL preferred (data URIs get stripped by Gmail on paste).
- `core` public API is exported only from `packages/core/src/index.ts`.

### Web app

- **Routing:** hash router (`#/compose/...`), so static hosting and the offline PWA need no
  server rewrites. Routes live in `apps/web/src/app/routes.tsx` (shared with tests).
- **Database:** components get the Dexie instance from `useDb()` and go through repositories
  (`templatesRepo(db)`, `themesRepo(db)`, `brandsRepo(db)`, `draftsRepo(db)`), which validate with
  the core Zod schemas on write. Reactive reads use `useLiveQuery`. A `meta` table holds app
  bookkeeping (applied seed version). Built-ins have stable ids (`builtin:...`) and are seeded
  by seed version (each built-in has a `since` version: an upgrade adds only newer ones, and an
  `updated` version: an upgrade replaces copies still marked `builtIn`, i.e. never edited), so
  a deleted built-in is never re-added and an edited one is never overwritten.
- **i18n:** keys are typed from `en.json` (`t('nav.libary')` fails to compile); a test checks
  that `fr.json` and `en.json` have the same keys.
- **Compose output:** `features/compose/output.ts` wraps clipboard, share and `mailto:` behind an
  injectable `OutputEnv` (tested without a browser). On touch devices, Copy first tries
  `copyBySelection` (the email selected in a hidden same-origin iframe, so app CSS does not leak
  into the copied HTML, then `execCommand('copy')`), which must run before any `await`. Copy is blocked until required fields are
  filled; the preview renders in `partial` mode. Compose is a lazy route so the render pipeline
  stays out of the main bundle.
- **Files:** `lib/files.ts` `saveFile()` downloads on desktop and opens the share sheet on touch
  devices (`pointer: coarse` + `navigator.canShare({ files })`); imports use a native file input
  (`FilePickerButton`). `db/transfer.ts` holds template/theme import/export and the `.zip` backup:
  imports are validated (`parseTemplate` + `checkFieldTypes`, `parseThemeImport`) and never
  partially applied. It is not exported from `@/db` (it pulls in Handlebars): import it from
  `@/db/transfer` in lazy pages, or with `await import()` in always-loaded ones (Library).
- **Themes and brands:** built-in themes are the files in `themes/` (seeded with stable ids);
  `useThemes(db)` gives the list and the selected theme (a `meta` preference shared by Compose,
  Editor, Brand and Themes). Brands work the same way: `brandsRepo(db)` (the `brand` table, one
  row per brand with a `name`; the first brand has id `default`, created on the first visit of
  the Brand page) and `useBrands(db)` with a `selectedBrandId` preference; `BrandSelect` /
  `ThemeSelect` show only when there are 2+. A missing name reads "My brand"
  (`useBrandName`). The brand page autosaves valid values only; an uploaded logo is a
  data URI (≤ 200 KB, PNG/JPEG/GIF/WebP) and always shows the "Gmail strips it" warning.
- **Bundle:** every page that renders an email is a lazy route; keep the main chunk free of the
  render pipeline.
- **Template editor:** a working copy saved explicitly (unsaved changes block navigation);
  validated with `validateTemplate` + `checkFieldTypes`; preview uses sample values in `partial`
  mode. Editor is a lazy route (CodeMirror). In tests, mock `features/editor/CodeEditor` with a
  textarea (CodeMirror needs layout APIs jsdom lacks).
- **PWA:** `vite-plugin-pwa` (generateSW, `autoUpdate`) precaches the whole build, lazy pages
  included, so the app works offline. `base: './'` (relative URLs) so one build works at a domain
  root or under a sub-path. Icons come from `apps/web/scripts/generate-icons.mjs` (`pnpm -F web
icons`). Install: `lib/install.ts` keeps `beforeinstallprompt` for an Install button; iOS gets
  Share → "Add to Home Screen" steps (`InstallBanner`).
- **Startup:** the seed module (and the yaml parser) is imported only when `needsSeed(db)` says
  so; `seedDatabase` is imported from `@/db/seed`, not the `@/db` barrel. Pages pass core's
  `DEFAULT_THEME` to `useThemes(db, DEFAULT_THEME)` for the same reason.
- **Errors and empty states:** a pathless route with `errorElement: <RouteError />` keeps the
  navigation when a page fails. Empty lists use `EmptyState` (what is missing + next action).
- **Keyboard:** `hooks/useShortcut.ts` (Ctrl/⌘+Enter copy, Ctrl/⌘+Shift+Enter copy text,
  Ctrl/⌘+S save in the editor); buttons expose `aria-keyshortcuts` and a title with the keys.
- **A11y:** focus moves to the page `h1` after navigation; skip link to `#main`; an accessible
  name must contain the visible label (axe `label-content-name-mismatch`).
- **E2E:** Playwright in `apps/web/e2e` against the production build (`vite preview`), projects
  `desktop` and `mobile` (Pixel 7), Chromium only: compose → clipboard, drafts, offline,
  manifest, and axe WCAG 2.1 A/AA on every page (the email preview iframe is excluded: it is
  user content). `@playwright/test` is pinned to the Playwright version of the dev container.
- **Tests:** `fake-indexeddb` provides IndexedDB in Vitest; use `createTestDatabase()` for a
  fresh database per test.

### Mobile

The app must be usable on phones as an installed PWA (Android Chrome install,
iOS Safari "Add to Home Screen").

- **Compose flow is mobile-first** (pick template → form → preview → copy/share).
  Template and theme editors are desktop-first; they only need to stay usable on mobile.
- **Tailwind:** write the mobile layout first, add `md:` breakpoints for desktop.
- **Touch targets ≥ 44px**; the primary action (Copy / Share) sits in a sticky bottom bar on mobile.
- **Color picker:** native `<input type="color">`, no library.
- **Output on mobile:** rich HTML paste into the Gmail / Outlook mobile apps is unreliable.
  Provide fallbacks: `navigator.share` (text), `mailto:` (text), copy plain text.
  Rich HTML copy remains the primary path on desktop.
- **Storage:** call `navigator.storage.persist()` on first launch. iOS Safari may evict IndexedDB
  after 7 days without use if the app is not installed — show a hint suggesting installation.
- **Data is local per device:** phone ↔ desktop transfer goes through export/import
  (file, later QR code). No sync in MVP.

## File formats

Template (`templates/weekly-report.md`):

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
  - { id: next, type: list, label: Planned next week, optional: true }
  - { id: blockers, type: textarea, optional: true }
---

Hello {{client}},

**Done this week**
{{field "done"}}

{{#if next}}
**Planned next week**
{{field "next"}}
{{/if}}

{{#if blockers}}
**Attention points**: {{blockers}}
{{/if}}
```

Theme (`themes/minimal.theme.md`): frontmatter declares the brand tokens it uses
(type `color` | `image` | `font` | `text`, optional `label` and `default`); the body is the HTML layout.

<!-- prettier-ignore -->
```markdown
---
formatVersion: 1
name: Minimal
tokens:
  primary: { type: color, default: "#1f2937" }
  logo: { type: image }
  font: { type: font, default: "Arial, Helvetica, sans-serif" }
---
<table role="presentation" width="100%">…{{{content}}}…</table>
```

Brand values (`primary`, `accent`, `logo`, `font`, `signature`) override token defaults and are
referenced in theme HTML as `{{brand.primary}}`, `{{brand.logo}}`, etc.

Parsing rules (`packages/core/src/format`):

- `parseX(source)` never throws on bad input: it returns `{ ok: true, value }` or
  `{ ok: false, issues }`, each issue with `path`, `message` and `line` (`formatIssues` for display).
- Objects are strict: unknown keys are reported (catches typos).
- `serializeX` writes canonical files (fixed key order, flow-style list items, Handlebars strings
  double-quoted); `serialize(parse(md))` is stable. Files in `templates/` and `themes/` are
  canonical and excluded from Prettier.

Rendering rules (`packages/core/src/render`):

- User values are escaped before Handlebars (HTML + Markdown in the html pass, Markdown only in
  the text pass), so typed text is never interpreted as markup. Numeric entities from the HTML
  pass (`&#39;`) must not get their `#` Markdown-escaped, or Markdown shows them literally.
- `{{field "id"}}` output is inserted after Markdown via slot markers, never parsed as Markdown.
- Handlebars runs in an isolated instance: `strict` (unknown variables are errors),
  known helpers only (`if`, `unless`, `each`, `with`, `field`), no partials, no prototype access.
- Imported themes go through `checkTheme` (`parseThemeImport`): no `<script>`, `<iframe>`,
  forms or other active tags, no `on*=` handlers, no `javascript:` URLs, no CSS expressions or
  `@import`, exactly one `{{{content}}}`, only declared tokens. Backups apply the same checks.
- `DEFAULT_THEME` (core fallback) is `themes/minimal.theme.md`; a test keeps them identical.
- Theme brand tokens are format-checked per type (hex color, `https:`/`data:image/` URL,
  font stack with single quotes only) and fall back to the token default when invalid.
- `sanitize` needs a DOM: tests that call it use `// @vitest-environment jsdom`.
- `packages/core` is `"sideEffects": false`: keep module top-level code free of side effects
  so unused parts are tree-shaken from the web bundle.

Backup (`packages/core/src/backup`): a `.zip` with `manifest.json` (`backupVersion`), canonical
`templates/*.md` and `themes/*.theme.md`, `brands.json` (`[{ id, name, brand }]`, version 2;
version 1 had a single `brand.json`, still read as the `default` brand) and `drafts.json`. `readBackup` validates
every entry before returning anything; newer `backupVersion`s are rejected.

## Commands

```bash
pnpm install
pnpm dev            # apps/web dev server
pnpm test           # all Vitest suites
pnpm -F core test   # core only
pnpm validate       # every file in templates/ and themes/ (also in CI)
pnpm lint
pnpm build
pnpm -F web test:e2e   # build + Playwright E2E (desktop + mobile)
```

## Release

- GitHub Pages deploy: `.github/workflows/deploy.yml` on push to `main` (Pages source: GitHub Actions).
- Format docs: `docs/template-format.md`, `docs/theme-format.md`; keep them in sync with `core`.
- Update `CHANGELOG.md` for user-visible changes.

## Conventions

- Code, comments, commits, docs: **English**. UI: FR + EN via i18n keys.
- Conventional Commits (`feat(core): ...`, `fix(web): ...`).
- TypeScript `strict: true`, no `any` except in the field registry map.
- Write tests for every `core` function before wiring it into the UI.
- Small PR-sized steps; update `docs/ROADMAP.md` checkboxes when a step is done.
- License: MIT.
