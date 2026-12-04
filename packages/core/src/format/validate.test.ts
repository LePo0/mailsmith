import { describe, expect, it } from 'vitest';
import type { Template } from './schemas';
import { validateTemplate, validateTheme } from './validate';

const template: Template = {
  formatVersion: 1,
  name: 'T',
  subject: 'S',
  fields: [{ id: 'a', type: 'text' }],
  body: 'B',
};

describe('validateTemplate', () => {
  it('accepts a valid template', () => {
    expect(validateTemplate(template)).toEqual({ ok: true, value: template });
  });

  it('reports readable issues without lines', () => {
    const result = validateTemplate({
      ...template,
      name: ' ',
      fields: [
        { id: 'a', type: 'text' },
        { id: 'a', type: 'text', extra: 1 },
      ],
    });
    expect(result).toEqual({
      ok: false,
      issues: [
        { path: 'name', message: 'must not be empty' },
        { path: 'fields[1].extra', message: 'is not a known property' },
        { path: 'fields[1].id', message: '"a" is already used by another field' },
      ],
    });
  });
});

describe('validateTheme', () => {
  it('reports a missing body', () => {
    expect(validateTheme({ formatVersion: 1, name: 'T', tokens: {} })).toEqual({
      ok: false,
      issues: [{ path: 'body', message: 'is required' }],
    });
  });
});
