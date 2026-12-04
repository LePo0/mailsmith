---
formatVersion: 1
name: Project status
description: One update covering several projects, with a status for each.
subject: "Project status – {{period}}"
fields:
  - { id: recipient, type: text, label: Recipient name }
  - { id: period, type: text, label: Period }
  - id: projects
    type: repeat
    label: Projects
    fields:
      - { id: name, type: text, label: Project }
      - { id: status, type: select, label: Status, options: [ On track, At risk, Late, Done ] }
      - { id: progress, type: list, label: Progress }
      - { id: next, type: list, label: Next steps, optional: true }
  - { id: notes, type: textarea, label: Other notes, optional: true }
---
Hi {{recipient}},

Here is where our projects stand for {{period}}.

{{#each projects}}
**{{name}}** – {{status}}
{{#each progress}}
- {{this}}
{{/each}}
{{#if next}}

*Next:*
{{#each next}}
- {{this}}
{{/each}}
{{/if}}

{{/each}}
{{#if notes}}
**Notes**: {{notes}}
{{/if}}

Let me know if you have any questions.
