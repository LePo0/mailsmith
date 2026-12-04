import { describe, expect, it } from 'vitest';
import type { Template } from '../format/schemas';
import { validateValues } from './values';

const template: Template = {
  formatVersion: 1,
  name: 'T',
  subject: '',
  body: '',
  fields: [
    { id: 'name', type: 'text' },
    { id: 'items', type: 'list' },
    { id: 'notes', type: 'textarea', optional: true },
  ],
};

describe('validateValues', () => {
  it('fills defaults and drops unknown keys', () => {
    expect(validateValues(template, { name: 'A', items: ['x'], extra: 1 })).toEqual({
      ok: true,
      value: { name: 'A', items: ['x'], notes: '' },
    });
  });

  it('reports empty required fields, but not optional ones', () => {
    expect(validateValues(template, { name: ' ', items: [''] })).toEqual({
      ok: false,
      issues: [
        { path: 'name', message: 'is required' },
        { path: 'items', message: 'is required' },
      ],
    });
  });

  it('skips required checks in partial mode', () => {
    expect(validateValues(template, {}, { partial: true })).toEqual({
      ok: true,
      value: { name: '', items: [], notes: '' },
    });
  });

  it('replaces values of the wrong type (stale drafts) with the default', () => {
    expect(validateValues(template, { name: 'A', items: 'x' }, { partial: true })).toEqual({
      ok: true,
      value: { name: 'A', items: [], notes: '' },
    });
    expect(validateValues(template, { name: 'A', items: 'x' })).toMatchObject({
      ok: false,
      issues: [{ path: 'items', message: 'is required' }],
    });
  });

  it('drops a select choice that is no longer an option', () => {
    const t = { ...template, fields: [{ id: 's', type: 'select', options: ['A', 'B'] }] };
    expect(validateValues(t, { s: 'B' })).toEqual({ ok: true, value: { s: 'B' } });
    expect(validateValues(t, { s: 'C' }, { partial: true })).toEqual({
      ok: true,
      value: { s: '' },
    });
  });

  it('reports unknown field types', () => {
    const t = { ...template, fields: [{ id: 'd', type: 'color' }] };
    expect(validateValues(t, {})).toMatchObject({
      ok: false,
      issues: [{ path: 'fields[0].type', message: '"color" is not a known field type' }],
    });
  });

  it('ignores inherited properties of values', () => {
    const values = Object.create({ name: 'inherited' }) as Record<string, unknown>;
    expect(validateValues(template, values, { partial: true })).toMatchObject({
      ok: true,
      value: { name: '' },
    });
  });
});
