# Template format

A template is a Markdown file with a YAML frontmatter. It describes **content and fields only**:
colors, logo and layout come from the theme and the user's brand.

```markdown
---
formatVersion: 1
name: Weekly client report
description: Short status update for a client.
subject: 'Weekly report {{week}} – {{project}}'
fields:
  - { id: client, type: text, label: Client name }
  - { id: project, type: text }
  - { id: week, type: text }
  - { id: done, type: list, label: Done this week }
  - { id: blockers, type: textarea, optional: true }
---

Hello {{client}},

**Done this week**
{{field "done"}}

{{#if blockers}}
**Attention points**: {{blockers}}
{{/if}}
```

## Frontmatter

| Key             | Required | Description                                                                      |
| --------------- | -------- | -------------------------------------------------------------------------------- |
| `formatVersion` | yes      | Always `1` for now. Older versions are migrated when a file is read.             |
| `name`          | yes      | Shown in the library. Must not be empty.                                         |
| `description`   | no       | One sentence shown under the name.                                               |
| `locale`        | no       | Language of the email, e.g. `fr-FR`: formats dates and numbers. Default `en-US`. |
| `subject`       | yes      | Email subject. Can use `{{fieldId}}` (plain text, one line).                     |
| `fields`        | no       | The form, in order. Each field is `{ id, type, label?, optional?, options? }`.   |

Unknown keys are errors (so typos such as `labell:` are caught), and each error says on which
line it is.

### Fields

| Key        | Description                                                                              |
| ---------- | ---------------------------------------------------------------------------------------- |
| `id`       | Name used in the body: letters, digits and `_`, starting with a letter or `_`. Unique.   |
| `type`     | One of the field types below.                                                            |
| `label`    | Form label. Defaults to the `id`.                                                        |
| `optional` | `true` if the email can be copied with this field empty. Fields are required by default. |
| `options`  | `select` fields only: the choices, e.g. `options: [Friendly, Firm]`.                     |
| `fields`   | `repeat` fields only: the fields of each item (any type except `repeat`).                |

### Field types

| Type       | Form input                 | `{{id}}` in the body                               | `{{field "id"}}` in the body              |
| ---------- | -------------------------- | -------------------------------------------------- | ----------------------------------------- |
| `text`     | One line                   | The text                                           | The text                                  |
| `textarea` | Several lines              | The text                                           | The text, line breaks kept                |
| `list`     | One item per line          | —                                                  | A bulleted list (empty lines are ignored) |
| `date`     | Date picker                | Long date: "December 4, 2026", "4 décembre 2026"   | Same                                      |
| `number`   | Number (numeric keyboard)  | With the locale's separators: "1,234.5", "1 234,5" | Same                                      |
| `select`   | One choice among `options` | The chosen option                                  | The chosen option                         |
| `repeat`   | A card per item, + Add     | — (loop with `{{#each id}}`)                       | One bullet per item, values joined by "–" |

Dates and numbers are formatted with the template's `locale`. An empty date or number is falsy,
so `{{#if amount}}…{{/if}}` hides a part when it is not filled (`0` counts as filled).

```yaml
locale: fr-FR
fields:
  - { id: due, type: date, label: Due date }
  - { id: amount, type: number, label: Amount }
  - { id: tone, type: select, label: Tone, options: [Friendly, Firm] }
```

### Repeatable sections

A `repeat` field lets the user add as many items as needed (projects, invoices, attendees), each
with the same sub-fields. Loop over the items with `{{#each id}}`: inside the loop, use the
sub-field ids directly. Dates and numbers are already formatted, and `{{#each}}` over a `list`
sub-field works as usual. Blank items are ignored; a required sub-field must be filled in every
item that was started.

```yaml
fields:
  - id: projects
    type: repeat
    label: Projects
    fields:
      - { id: name, type: text, label: Project }
      - { id: status, type: select, label: Status, options: [On track, Late] }
      - { id: next, type: list, label: Next steps, optional: true }
```

```handlebars
{{#each projects}}
  **{{name}}** –
  {{status}}
  {{#if next}}
    {{#each next}}
      -
      {{this}}
    {{/each}}
  {{/if}}
{{/each}}
```

## Body

The body is **Markdown** (bold, italics, links, headings, lists) with **Handlebars** tags:

- `{{id}}`: the value of a field.
- `{{field "id"}}`: the field rendered by its type, e.g. a real bulleted list for `list`
  fields. Put it on its own line for block types such as `list`.
- `{{#if id}}…{{/if}}`, `{{#unless id}}…{{/unless}}`: show a part only when a field is filled
  (or empty). Useful with `optional: true` fields. `{{else}}` works too.
- `{{#each id}}…{{this}}…{{/each}}`: loop over the items of a `list` field; for a `repeat`
  field, use the sub-field ids inside the loop.

Rules that keep templates safe and predictable:

- What users type is **always treated as text**: `<b>` or `**bold**` typed in a field is shown as
  is, never interpreted as HTML or Markdown.
- Using a field that does not exist (`{{clinet}}`) is an error, not a silent blank.
- Only the helpers above exist: no custom helpers, no partials, no HTML-unescaped `{{{ }}}`.
- HTML in the body is sanitized before preview and copy (no scripts, no event handlers).

## Canonical form

Files in `templates/` are kept in a canonical form: fixed key order, one field per line in flow
style (a `repeat` field in block style, its sub-fields one per line), Handlebars strings in
double quotes. The easiest way to get it is to create the template in the app and use
**Export .md**. `pnpm validate` shows the expected text when a file differs.

## Checking a file

```bash
pnpm validate   # every file in templates/ and themes/
```

In the app, **Import .md** in the library validates a file and lists its errors with line numbers.
