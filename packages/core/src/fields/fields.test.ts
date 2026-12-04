import { describe, expect, it } from 'vitest';
import { fieldTypes, getFieldType } from './registry';

describe('field registry', () => {
  it('has text, textarea and list', () => {
    expect(Object.keys(fieldTypes).sort()).toEqual(['list', 'text', 'textarea']);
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
    expect(text.toHtml('<b>Tom & "Jerry"</b>')).toBe(
      '&lt;b&gt;Tom &amp; &quot;Jerry&quot;&lt;/b&gt;',
    );
    expect(text.toText('<b>x</b>')).toBe('<b>x</b>');
  });
  it('treats whitespace as empty', () => {
    expect(text.isEmpty('  ')).toBe(true);
    expect(text.isEmpty('a')).toBe(false);
  });
});

describe('textarea', () => {
  const textarea = fieldTypes.textarea!;
  it('keeps line breaks', () => {
    expect(textarea.toHtml('a <1>\nb\n')).toBe('a &lt;1&gt;<br>\nb');
    expect(textarea.toText('\na\nb\n')).toBe('a\nb');
  });
});

describe('list', () => {
  const list = fieldTypes.list!;
  it('renders a bullet list, skipping blank items', () => {
    expect(list.toHtml(['One', ' ', '<Two>'])).toBe(
      '<ul>\n<li>One</li>\n<li>&lt;Two&gt;</li>\n</ul>',
    );
    expect(list.toText(['One', '', 'Two'])).toBe('- One\n- Two');
  });
  it('renders nothing for an empty list', () => {
    expect(list.toHtml(['', '  '])).toBe('');
    expect(list.isEmpty(['', '  '])).toBe(true);
  });
  it('is a block field', () => {
    expect(list.block).toBe(true);
  });
});

describe('checkFieldTypes', () => {
  it('reports unknown field types', async () => {
    const { checkFieldTypes } = await import('./registry');
    expect(
      checkFieldTypes({
        fields: [{ type: 'text' }, { type: 'date' }],
      }),
    ).toEqual([{ path: 'fields[1].type', message: '"date" is not a known field type' }]);
  });
});
