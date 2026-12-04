import { describe, expect, it } from 'vitest';
import type { Template } from '../format/schemas';
import { escapeMarkdown, fillBody, fillSubject, resolveSlots } from './fill';

const make = (body: string, subject = ''): Template => ({
  formatVersion: 1,
  name: 'T',
  subject,
  body,
  fields: [
    { id: 'name', type: 'text' },
    { id: 'items', type: 'list' },
    { id: 'notes', type: 'textarea' },
  ],
});

const values = { name: 'Ann', items: ['a', 'b'], notes: '' };

function fill(
  body: string,
  vals: Record<string, unknown> = values,
  mode: 'html' | 'text' = 'html',
) {
  const result = fillBody(make(body), vals, mode);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.value;
}

function fillError(body: string) {
  const result = fillBody(make(body), values, 'html');
  if (result.ok) throw new Error('expected an error');
  return result.issues;
}

describe('fillBody', () => {
  it('substitutes variables and supports #if / #each', () => {
    const out = fill('Hi {{name}}{{#if notes}} N{{/if}}{{#each items}} [{{this}}]{{/each}}');
    expect(out.markdown).toBe('Hi Ann [a] [b]');
  });

  it('escapes HTML and Markdown in values (html mode)', () => {
    expect(fill('{{name}}', { ...values, name: '<img src=x> **bold** & co' }).markdown).toBe(
      '&lt;img src=x&gt; \\*\\*bold\\*\\* &amp; co',
    );
  });

  it('only escapes Markdown in text mode', () => {
    expect(fill('{{name}}', { ...values, name: '<b> *x*' }, 'text').markdown).toBe(
      '\\<b\\> \\*x\\*',
    );
  });

  it('turns {{field}} into slots; block fields get their own paragraph', () => {
    const out = fill('A {{field "name"}} B\n{{field "items"}}');
    expect(out.markdown).toBe('A MAILSMITHSLOT0X B\n\n\nMAILSMITHSLOT1X\n\n');
    expect(out.slots).toEqual(['Ann', '<ul>\n<li>a</li>\n<li>b</li>\n</ul>']);
    expect(fill('{{field "items"}}', values, 'text').slots).toEqual(['- a\n- b']);
  });

  it('reports unknown variables with their line', () => {
    expect(fillError('Hello\n{{clinet}}')).toEqual([
      { path: 'body', line: 2, message: 'uses unknown variable "clinet"' },
    ]);
  });

  it('reports syntax errors with their line', () => {
    expect(fillError('ok\n{{#if name}}\nno end')).toEqual([
      expect.objectContaining({ path: 'body', message: expect.stringContaining('syntax error') }),
    ]);
  });

  it('reports {{field}} with an unknown id', () => {
    expect(fillError('{{field "nope"}}')[0]?.message).toContain('unknown field "nope"');
  });

  it.each([['{{constructor}}'], ['{{__proto__}}'], ['{{constructor.name}}x']])(
    'does not expose the prototype through %s',
    (body) => {
      const result = fillBody(make(body), values, 'html');
      expect(result.ok ? result.value.markdown : '').not.toMatch(/function|Object|\[native/);
    },
  );

  it.each([
    ['{{name.constructor}}'],
    ['{{lookup this "constructor"}}'],
    ['{{log "x"}}'],
    ['{{#with name}}{{constructor.name}}{{/with}}'],
    ['{{> partial}}'],
    ['{{helperMissing}}'],
  ])('blocks %s', (body) => {
    expect(fillBody(make(body), values, 'html').ok).toBe(false);
  });
});

describe('fillSubject', () => {
  it('fills a single plain-text line without escaping', () => {
    const result = fillSubject(make('', 'Re: {{name}} *&* <x>\n {{field "items"}}'), values);
    expect(result).toEqual({ ok: true, value: 'Re: Ann *&* <x> - a, - b' });
  });
});

describe('resolveSlots', () => {
  it('replaces block paragraphs and inline markers (html)', () => {
    expect(
      resolveSlots(
        '<p>MAILSMITHSLOT0X</p>\n<p>x MAILSMITHSLOT1X</p>',
        ['<ul></ul>', 'Ann'],
        'html',
      ),
    ).toBe('<ul></ul>\n<p>x Ann</p>');
  });
  it('drops empty block paragraphs', () => {
    expect(resolveSlots('<p>a</p>\n<p>MAILSMITHSLOT0X</p>\n', [''], 'html')).toBe('<p>a</p>\n');
  });
});

describe('escapeMarkdown', () => {
  it('escapes Markdown punctuation', () => {
    expect(escapeMarkdown('1. *a* [b](c) #d')).toBe('1\\. \\*a\\* \\[b\\]\\(c\\) \\#d');
  });
});

describe('blank list items', () => {
  it('are ignored by {{#if}} and {{#each}}', () => {
    const template: Template = {
      formatVersion: 1,
      name: 'T',
      subject: '',
      fields: [{ id: 'items', type: 'list', optional: true }],
      body: '{{#if items}}Items:{{#each items}} {{this}}{{/each}}{{else}}None{{/if}}',
    };
    const fill = (items: string[]) => {
      const result = fillBody(template, { items }, 'text');
      return result.ok ? result.value.markdown : result.issues;
    };
    expect(fill(['', '  '])).toBe('None');
    expect(fill(['a', ' ', 'b'])).toBe('Items: a b');
  });
});
