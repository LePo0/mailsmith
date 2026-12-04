---
formatVersion: 1
name: Weekly client report
subject: "Weekly report {{week}} – {{project}}"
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
