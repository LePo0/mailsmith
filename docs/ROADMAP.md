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

- [ ] Zod schemas: `Template`, `Field`, `Theme`, `Brand`
- [ ] `parseTemplate(md)` / `serializeTemplate(t)` (frontmatter split + `yaml`)
- [ ] `formatVersion` check + migration hook (no-op for v1)
- [ ] Clear error messages for invalid files (field, line if possible)
- [ ] Fixture: `templates/weekly-report.md`

**Done when:** round-trip test `serialize(parse(md))` is stable; invalid files give readable errors.

## Step 2 — Core: fields + rendering

- [ ] Field registry with `text`, `textarea`, `list`
- [ ] `validateValues(template, values)`
- [ ] `fillBody` (Handlebars, `{{field "id"}}` helper, no prototype access)
- [ ] `markdownToHtml` (marked), `toPlainText`
- [ ] `applyTheme` with a default built-in theme + brand tokens
- [ ] `inlineCss` (juice/client), `sanitize` (DOMPurify)
- [ ] `render(template, values, theme, brand) → { subject, html, text }`

**Done when:** snapshot tests produce expected HTML/text for the fixture template.

## Step 3 — Web shell

- [ ] Tailwind + shadcn/ui setup, layout with sidebar
- [ ] react-i18next with `fr.json` / `en.json`, language switcher
- [ ] Routes: Library, Compose, Editor, Brand, Themes
- [ ] Dexie DB: `templates`, `themes`, `brand`, `drafts` tables + repositories
- [ ] Seed built-in template and theme on first launch

**Done when:** app runs, switches FR/EN, lists the seeded template from IndexedDB.

## Step 4 — Compose flow (MVP core value)

- [ ] Pick a template → form generated from `fields` (web editor registry)
- [ ] Live preview (sanitized HTML in an iframe)
- [ ] Copy as rich HTML (`navigator.clipboard.write`, `text/html` + `text/plain`)
- [ ] Copy subject, `mailto:` fallback (text only)
- [ ] Autosave last values per template (drafts)

**Done when:** you can produce your real weekly report and paste it correctly in Outlook and Gmail.

## Step 5 — Template management

- [ ] Create / edit / duplicate / delete templates
- [ ] Field list editor (add, reorder, type, label, optional)
- [ ] Body editor (CodeMirror, Markdown + Handlebars) with live preview
- [ ] Import `.md` (validate, show errors) / export `.md`
- [ ] Export / import all data as a `.zip` backup

**Done when:** a template created in the app, exported, then re-imported is identical.

## Step 6 — Brand + themes

- [ ] Brand page: color pickers, logo (URL or upload, with warning), font (web-safe list), signature
- [ ] 2 built-in themes (e.g. "Header banner", "Minimal")
- [ ] Theme picker in Compose, preview updates live
- [ ] Theme import/export with security checks (no scripts, `{{{ }}}` only for `content`)

**Done when:** the same template renders with your company colors and logo in both themes.

## Step 7 — PWA + polish

- [ ] vite-plugin-pwa: manifest, icons, offline cache
- [ ] Empty states, error states, keyboard shortcuts for copy
- [ ] Basic a11y pass (labels, focus, contrast)
- [ ] Playwright E2E: compose → copy

**Done when:** app installs on desktop, works offline, E2E passes in CI.

## Step 8 — Open-source release v0.1.0

- [ ] README with screenshots + GIF, demo deployed on GitHub Pages
- [ ] `CONTRIBUTING.md` + `docs/template-format.md` + `docs/theme-format.md`
- [ ] Issue/PR templates, "Submit a template" guide (PR into `templates/`)
- [ ] CI check that validates every file in `templates/` and `themes/`
- [ ] Tag `v0.1.0`

## Later

- More field types: `date`, `number`, `select`, `table`, repeatable sections
- In-app gallery fetching community templates from the repo
- Tauri desktop app, browser extension reusing `core`
- Multiple brands (several clients/companies)
