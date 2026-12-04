import type { Template } from '@mailsmith/core';
import { templatesRepo, type MailsmithDb } from '@/db';

/** Starting point for a template created in the app (texts come from i18n). */
export function blankTemplate(texts: { name: string; greeting: string }): Template {
  return {
    formatVersion: 1,
    name: texts.name,
    subject: '{{subject}}',
    fields: [
      { id: 'subject', type: 'text' },
      { id: 'name', type: 'text' },
      { id: 'message', type: 'textarea' },
    ],
    body: `${texts.greeting} {{name}},\n\n{{message}}\n`,
  };
}

export function createTemplate(db: MailsmithDb, texts: { name: string; greeting: string }) {
  return templatesRepo(db).save(blankTemplate(texts), { builtIn: false });
}

/** Saves a copy under a new id. Returns the new id. */
export function duplicateTemplate(db: MailsmithDb, template: Template, name: string) {
  return templatesRepo(db).save({ ...template, name }, { builtIn: false });
}
