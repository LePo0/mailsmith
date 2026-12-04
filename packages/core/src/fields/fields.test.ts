import { describe, expect, it } from 'vitest';
import type { Field } from '../format/schemas';
import { checkFieldTypes, coerceValue, fieldTypes, getFieldType } from './registry';
import type { FieldContext } from './types';

const en = (field: Partial<Field> = {}): FieldContext => ({
  field: { id: 'f', type: 'text', ...field },
  locale: 'en-US',
});
const fr = (field: Partial<Field> = {}): FieldContext => ({ ...en(field), locale: 'fr-FR' });

describe('field registry', () => {
  it('has the built-in types', () => {
    expect(Object.keys(fieldTypes).sort()).toEqual([
      'date',
      'list',
      'number',
      'select',
      'text',
      'textarea',
    ]);
  });

  it('does not resolve prototype keys as field types', () => {
    expect(getFieldType('constructor')).toBeUndefined();
    expect(getFieldType('toString')).toBeUndefined();
  });

  it.each(Object.values(fieldTypes))('$type: default value is valid and empty', (fieldType) => {
    expect(fieldType.schema.safeParse(fieldType.defaultValue).success).toBe(true);
    expect(fieldType.isEmpty(fieldType.defaultValue)).toBe(true);
  });
});

describe('text', () => {
  const text = fieldTypes.text!;
  it('escapes HTML', () => {
    expect(text.toHtml('<b>Tom & "Jerry"</b>', en())).toBe(
      '&lt;b&gt;Tom &amp; &quot;Jerry&quot;&lt;/b&gt;',
    );
    expect(text.toText('<b>x</b>', en())).toBe('<b>x</b>');
  });
  it('treats whitespace as empty', () => {
    expect(text.isEmpty('  ')).toBe(true);
    expect(text.isEmpty('a')).toBe(false);
  });
});

describe('textarea', () => {
  const textarea = fieldTypes.textarea!;
  it('keeps line breaks', () => {
    expect(textarea.toHtml('a <1>\nb\n', en())).toBe('a &lt;1&gt;<br>\nb');
    expect(textarea.toText('\na\nb\n', en())).toBe('a\nb');
  });
});

describe('list', () => {
  const list = fieldTypes.list!;
  it('renders a bullet list, skipping blank items', () => {
    expect(list.toHtml(['One', ' ', '<Two>'], en())).toBe(
      '<ul>\n<li>One</li>\n<li>&lt;Two&gt;</li>\n</ul>',
    );
    expect(list.toText(['One', '', 'Two'], en())).toBe('- One\n- Two');
  });
  it('renders nothing for an empty list', () => {
    expect(list.toHtml(['', '  '], en())).toBe('');
    expect(list.isEmpty(['', '  '])).toBe(true);
  });
  it('is a block field', () => {
    expect(list.block).toBe(true);
  });
});

describe('date', () => {
  const date = fieldTypes.date!;
  it('accepts real YYYY-MM-DD dates or empty', () => {
    expect(date.schema.safeParse('2026-12-04').success).toBe(true);
    expect(date.schema.safeParse('').success).toBe(true);
    expect(date.schema.safeParse('2026-02-30').success).toBe(false);
    expect(date.schema.safeParse('04/12/2026').success).toBe(false);
  });
  it('formats as a long date in the locale, whatever the time zone', () => {
    expect(date.format!('2026-12-04', en())).toBe('December 4, 2026');
    expect(date.format!('2026-12-04', fr())).toBe('4 décembre 2026');
    expect(date.toHtml('2026-01-01', en())).toBe('January 1, 2026');
    expect(date.toText('', en())).toBe('');
  });
});

describe('number', () => {
  const number = fieldTypes.number!;
  it('accepts finite numbers or null', () => {
    expect(number.schema.safeParse(12.5).success).toBe(true);
    expect(number.schema.safeParse(null).success).toBe(true);
    expect(number.schema.safeParse('12').success).toBe(false);
    expect(number.schema.safeParse(Infinity).success).toBe(false);
  });
  it('formats with the locale separators', () => {
    expect(number.format!(1234.5, en())).toBe('1,234.5');
    // fr-FR groups with a narrow no-break space.
    expect(number.format!(1234.5, fr())).toBe('1 234,5');
    expect(number.format!(0, en())).toBe('0');
    expect(number.format!(null, en())).toBe('');
    expect(number.isEmpty(0)).toBe(false);
  });
});

describe('select', () => {
  const select = fieldTypes.select!;
  const field: Field = { id: 's', type: 'select', options: ['Low', '<High>'] };
  it('escapes the chosen option', () => {
    expect(select.toHtml('<High>', en(field))).toBe('&lt;High&gt;');
    expect(select.toText('<High>', en(field))).toBe('<High>');
  });
  it('drops a choice that is no longer an option', () => {
    expect(select.normalize!('Low', field)).toBe('Low');
    expect(select.normalize!('Medium', field)).toBe('');
  });
});

describe('checkFieldTypes', () => {
  it('reports unknown field types', () => {
    expect(
      checkFieldTypes({
        fields: [
          { id: 'a', type: 'text' },
          { id: 'b', type: 'color' },
        ],
      }),
    ).toEqual([{ path: 'fields[1].type', message: '"color" is not a known field type' }]);
  });

  it('checks select options', () => {
    expect(
      checkFieldTypes({
        fields: [
          { id: 'a', type: 'select' },
          { id: 'b', type: 'select', options: ['X', 'Y', 'X'] },
          { id: 'c', type: 'text', options: ['X'] },
          { id: 'd', type: 'select', options: ['X'] },
        ],
      }),
    ).toEqual([
      { path: 'fields[0].options', message: 'is required for a select field' },
      { path: 'fields[1].options[2]', message: '"X" is listed twice' },
      { path: 'fields[2].options', message: 'is not used by text fields' },
    ]);
  });
});

describe('coerceValue', () => {
  it('returns valid values and replaces invalid ones with the default', () => {
    const list: Field = { id: 'l', type: 'list' };
    expect(coerceValue(list, ['a'])).toEqual(['a']);
    expect(coerceValue(list, 'a')).toEqual([]);
    expect(coerceValue(list, undefined)).toEqual([]);
    expect(coerceValue({ id: 'n', type: 'number' }, '12')).toBeNull();
  });
});
