# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Email width slider in Compose, from 400px to full width: the preview follows, the copied
  email keeps that width in any email app, and the setting is remembered.
- Repeatable sections: a `repeat` field holds any number of items with the same sub-fields
  (projects, invoices, attendees). Add, remove and reorder items in Compose; loop over them with
  `{{#each}}` in the body; edit the sub-fields in the template editor.
- Built-in "Project status" template: one update covering several projects.

### Fixed

- Apostrophes typed in fields showed as `&#39;` in the copied email.
- Built-in themes "Minimal" and "Header banner" use the full width of the message instead of
  600px: pasted emails no longer look narrow, especially on phones. Existing copies are updated.
- Copy on phones and tablets: the email is now copied like a selection of the rendered page,
  which mobile email apps paste with formatting more often. "Email app" (`mailto:`) stays plain
  text: links cannot carry formatting.

## [0.2.0] - 2026-12-04

### Added

- Several brands, one per client or company: create, rename, duplicate and delete them on the
  Brand page, and switch brand in Compose and the template editor. Your existing brand becomes
  "My brand".
- Backups include every brand (backup version 2); older backups still restore.
- Field types `date` (date picker, long local date), `number` (numeric keyboard, local
  separators) and `select` (one choice among the template's `options`).
- Optional template `locale` (e.g. `fr-FR`) used to format dates and numbers; picker in the
  template editor.
- "Weekly client report": optional "Planned next week" list.

### Changed

- Built-in templates you have not edited are updated with the app: the weekly report gets the
  "Planned next week" list and "Meeting follow-up" a date field. Edited copies are kept as is.
- Blank list items are ignored by `{{#if}}` and `{{#each}}` too.
- Saved field values that no longer fit a field (after a type change or a removed option) are
  shown as empty instead of blocking the preview.

## [0.1.0] - 2026-12-04

First public release.

### Added

- Compose: pick a template, fill the generated form, live preview, copy as rich HTML + plain
  text for Outlook and Gmail, copy subject, share and `mailto:` fallbacks on phones; values are
  saved as drafts.
- Template editor: fields (text, long text, list), Markdown + Handlebars body with highlighting
  and live preview; create, duplicate, delete.
- Brand: colors, logo (URL or upload), web-safe font, signature.
- Themes: two built-in themes (Minimal, Header banner), theme picker, import/export with
  security checks.
- Import/export of templates (`.md`) and themes (`.theme.md`); full `.zip` backup and restore.
- Installable PWA that works offline; install hint on iOS.
- English and French interface.
- Built-in templates: Weekly client report, Meeting follow-up.

[Unreleased]: https://github.com/LePo0/mailsmith/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/LePo0/mailsmith/releases/tag/v0.2.0
[0.1.0]: https://github.com/LePo0/mailsmith/releases/tag/v0.1.0
