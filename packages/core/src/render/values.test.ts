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

  it('always reports values of the wrong type', () => {
    expect(validateValues(template, { name: 'A', items: 'x' }, { partial: true })).toEqual({
      ok: false,
      issues: [{ path: 'items', message: 'has an invalid value for a list field' }],
    });
  });

  it('reports unknown field types', () => {
    const t = { ...template, fields: [{ id: 'd', type: 'date' }] };
    expect(validateValues(t, {})).toMatchObject({
      ok: false,
      issues: [{ path: 'fields[0].type', message: '"date" is not a known field type' }],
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
