# mailsmith — Roadmap

Each step ends with a "Done when" check. Do them in order; tick boxes as you go.

## Step 0 — Repo setup

- [x] `pnpm init`, `pnpm-workspace.yaml` (`packages/*`, `apps/*`)
- [x] Shared `tsconfig.base.json` (strict), ESLint, Prettier
- [x] `packages/core` with Vitest, `apps/web` with Vite React TS
- [x] GitHub Actions: install → lint → test → build on every push/PR
- [x] `LICENSE` (MIT), minimal `README.md`, `CLAUDE.md`

**Done when:** `pnpm test` and `pnpm build` pass in CI on an empty skeleton.

## Step 1 — Core: formats

- [x] Zod schemas: `Template`, `Field`, `Theme`, `Brand`
- [x] `parseTemplate(md)` / `serializeTemplate(t)` (frontmatter split + `yaml`)
- [x] `formatVersion` check + migration hook (no-op for v1)
- [x] Clear error messages for invalid files (field, line if possible)
- [x] Fixture: `templates/weekly-report.md`

**Done when:** round-trip test `serialize(parse(md))` is stable; invalid files give readable errors.

## Step 2 — Core: fields + rendering

- [x] Field registry with `text`, `textarea`, `list`
- [x] `validateValues(template, values)`
- [x] `fillBody` (Handlebars, `{{field "id"}}` helper, no prototype access)
- [x] `markdownToHtml` (marked), `toPlainText`
- [x] `applyTheme` with a default built-in theme + brand tokens
- [x] `inlineCss` (juice/client), `sanitize` (DOMPurify)
- [x] `render(template, values, theme, brand) → { subject, html, text }`

**Done when:** snapshot tests produce expected HTML/text for the fixture template.

## Step 3 — Web shell

- [x] Tailwind + shadcn/ui setup, mobile-first responsive layout (bottom nav on mobile, sidebar on desktop)
- [x] react-i18next with `fr.json` / `en.json`, language switcher
- [x] Routes: Library, Compose, Editor, Brand, Themes
- [x] Dexie DB: `templates`, `themes`, `brand`, `drafts` tables + repositories
- [x] Seed built-in template and theme on first launch
- [x] Request persistent storage (`navigator.storage.persist()`) on first launch

**Done when:** app runs, switches FR/EN, lists the seeded template from IndexedDB.

## Step 4 — Compose flow (MVP core value)

- [x] Pick a template → form generated from `fields` (web editor registry)
- [x] Live preview (sanitized HTML in an iframe)
- [x] Copy as rich HTML (`navigator.clipboard.write`, `text/html` + `text/plain`)
- [x] Copy subject, `mailto:` fallback (text only)
- [x] Autosave last values per template (drafts)
- [x] Sticky bottom action bar on mobile (Copy / Share)
- [x] Share button (`navigator.share`, text) + copy plain text fallback

**Done when:** you can produce your real weekly report and paste it correctly in Outlook and Gmail;
paste is also tested in the Gmail and Outlook mobile apps (Android and/or iOS), with results
documented in `docs/mobile-paste-results.md`.

## Step 5 — Template management

- [x] Create / edit / duplicate / delete templates
- [x] Field list editor (add, reorder, type, label, optional)
- [x] Body editor (CodeMirror, Markdown + Handlebars) with live preview
- [x] Import `.md` (validate, show errors) / export `.md`
- [x] Export / import all data as a `.zip` backup
- [x] Export / import works from mobile (file picker + share sheet)

**Done when:** a template created in the app, exported, then re-imported is identical.

## Step 6 — Brand + themes

- [x] Brand page: color pickers, logo (URL or upload, with warning), font (web-safe list), signature
- [x] 2 built-in themes (e.g. "Header banner", "Minimal")
- [x] Theme picker in Compose, preview updates live
- [x] Theme import/export with security checks (no scripts, `{{{ }}}` only for `content`)

**Done when:** the same template renders with your company colors and logo in both themes.

## Step 7 — PWA + polish

- [x] vite-plugin-pwa: manifest, icons, offline cache
- [x] Empty states, error states, keyboard shortcuts for copy
- [x] Basic a11y pass (labels, focus, contrast)
- [x] Playwright E2E: compose → copy, also run with a mobile viewport
- [ ] Install prompts tested on Android Chrome and iOS Safari
- [x] "Install the app" hint on iOS (Add to Home Screen)

**Done when:** app installs on desktop, Android and iOS, works offline, E2E passes in CI (desktop + mobile viewport).

## Step 8 — Open-source release v0.1.0

- [ ] README with screenshots + GIF, demo deployed on GitHub Pages (README done; deploy workflow ready, Pages to enable)
- [x] `CONTRIBUTING.md` + `docs/template-format.md` + `docs/theme-format.md`
- [x] Issue/PR templates, "Submit a template" guide (PR into `templates/`)
- [x] CI check that validates every file in `templates/` and `themes/`
- [ ] Tag `v0.1.0`

## Later

- More field types: `date`, `number`, `select`, `table`, repeatable sections
- In-app gallery fetching community templates from the repo
- Tauri desktop app, browser extension reusing `core`
- Multiple brands (several clients/companies)
- QR-code transfer between devices
- Optional sync via a user-owned cloud file
