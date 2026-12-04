import { cleanField, moveRow, newField, sampleValues, toRows } from './fieldRows';

describe('field rows', () => {
  it('creates unique ids for new fields', () => {
    const rows = toRows([
      { id: 'field2', type: 'text' },
      { id: 'b', type: 'text' },
    ]);
    expect(newField(rows).field).toEqual({ id: 'field3', type: 'text' });
    expect(newField(toRows([{ id: 'field2', type: 'text' }])).field.id).toBe('field3');
  });

  it('moves rows and ignores moves past the ends', () => {
    const rows = toRows([
      { id: 'a', type: 'text' },
      { id: 'b', type: 'text' },
    ]);
    expect(moveRow(rows, 1, -1).map((r) => r.field.id)).toEqual(['b', 'a']);
    expect(moveRow(rows, 0, -1).map((r) => r.field.id)).toEqual(['a', 'b']);
    expect(new Set([...rows, ...moveRow(rows, 0, 1)].map((r) => r.key)).size).toBe(2);
  });

  it('drops empty labels and false optional flags', () => {
    expect(cleanField({ id: 'a', type: 'text', label: '  ', optional: false })).toEqual({
      id: 'a',
      type: 'text',
    });
    expect(cleanField({ id: 'a', type: 'list', label: 'A', optional: true })).toEqual({
      id: 'a',
      type: 'list',
      label: 'A',
      optional: true,
    });
  });

  it('builds sample values per field type', () => {
    expect(
      sampleValues({
        fields: [
          { id: 'a', type: 'text', label: 'Client' },
          { id: 'b', type: 'list' },
          { id: 'c', type: 'textarea' },
        ],
      }),
    ).toEqual({ a: '[Client]', b: ['Item 1', 'Item 2'], c: '[c]' });
    expect(
      sampleValues({
        fields: [
          { id: 'd', type: 'date' },
          { id: 'n', type: 'number' },
          { id: 's', type: 'select', options: ['Low', 'High'] },
        ],
      }),
    ).toEqual({ d: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), n: 1234.5, s: 'Low' });
  });

  it('builds sample items for repeat fields', () => {
    expect(
      sampleValues({
        fields: [
          {
            id: 'projects',
            type: 'repeat',
            fields: [
              { id: 'name', type: 'text', label: 'Name' },
              { id: 'tasks', type: 'list' },
            ],
          },
        ],
      }),
    ).toEqual({
      projects: [
        { name: '[Name]', tasks: ['Item 1', 'Item 2'] },
        { name: '[Name]', tasks: ['Item 1', 'Item 2'] },
      ],
    });
  });

  it('cleans sub-fields of repeat fields only', () => {
    expect(
      cleanField({
        id: 'r',
        type: 'repeat',
        label: ' ',
        fields: [{ id: 'a', type: 'text', label: '', optional: false }],
      }),
    ).toEqual({ id: 'r', type: 'repeat', fields: [{ id: 'a', type: 'text' }] });
    expect(cleanField({ id: 'r', type: 'repeat' })).toEqual({
      id: 'r',
      type: 'repeat',
      fields: [],
    });
    expect(cleanField({ id: 't', type: 'text', fields: [{ id: 'a', type: 'text' }] })).toEqual({
      id: 't',
      type: 'text',
    });
  });

  it('keeps trimmed, non-blank options for select fields only', () => {
    expect(cleanField({ id: 's', type: 'select', options: [' Low ', '', 'High', '  '] })).toEqual({
      id: 's',
      type: 'select',
      options: ['Low', 'High'],
    });
    expect(cleanField({ id: 's', type: 'text', options: ['Low'] })).toEqual({
      id: 's',
      type: 'text',
    });
  });
});
