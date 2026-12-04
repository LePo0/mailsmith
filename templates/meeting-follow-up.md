---
formatVersion: 1
name: Meeting follow-up
description: Recap of a meeting, with decisions and next steps.
subject: "Follow-up: {{topic}} ({{date}})"
fields:
  - { id: recipient, type: text, label: Recipient name }
  - { id: topic, type: text, label: Meeting topic }
  - { id: date, type: date, label: Meeting date }
  - { id: decisions, type: list, label: Decisions }
  - { id: actions, type: list, label: Next steps }
  - { id: notes, type: textarea, label: Other notes, optional: true }
---
Hi {{recipient}},

Thanks for your time today. Here is a short recap of our meeting about **{{topic}}**.

**Decisions**
{{field "decisions"}}

**Next steps**
{{field "actions"}}

{{#if notes}}
**Notes**: {{notes}}
{{/if}}

Let me know if I missed anything.
