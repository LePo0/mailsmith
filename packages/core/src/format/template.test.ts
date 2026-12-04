import { describe, expect, it } from 'vitest';
import { formatIssues } from './issues';
import { TemplateSchema, type Template } from './schemas';
import { parseTemplate, serializeTemplate } from './template';
import { readRepoFile } from '../test/fixtures';

const fixture = readRepoFile('templates/weekly-report.md');

function parseOk(source: string): Template {
  const result = parseTemplate(source);
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
}

function issuesOf(source: string) {
  const result = parseTemplate(source);
  if (result.ok) throw new Error('expected parse to fail');
  return result.issues;
}

describe('parseTemplate', () => {
  it('parses the weekly-report fixture', () => {
    const template = parseOk(fixture);
    expect(template).toMatchObject({
      formatVersion: 1,
      name: 'Weekly client report',
      subject: 'Weekly report {{week}} – {{project}}',
    });
    expect(template.fields).toEqual([
      { id: 'client', type: 'text', label: 'Client name' },
      { id: 'project', type: 'text' },
      { id: 'week', type: 'text' },
      { id: 'done', type: 'list', label: 'Done this week' },
      { id: 'next', type: 'list', label: 'Planned next week', optional: true },
      { id: 'blockers', type: 'textarea', optional: true },
    ]);
    expect(template.body.startsWith('Hello {{client}},\n')).toBe(true);
    expect(TemplateSchema.safeParse(template).success).toBe(true);
  });

  it('defaults fields to an empty list', () => {
    expect(parseOk('---\nformatVersion: 1\nname: N\nsubject: S\n---\nBody').fields).toEqual([]);
  });

  it('accepts CRLF files', () => {
    expect(parseOk(fixture.replace(/\n/g, '\r\n'))).toEqual(parseOk(fixture));
  });
});

describe('serializeTemplate', () => {
  it('reproduces the canonical fixture exactly', () => {
    expect(serializeTemplate(parseOk(fixture))).toBe(fixture);
  });

  it('round-trip serialize(parse(md)) is stable', () => {
    const messy = [
      '---',
      'subject: Hi {{name}}',
      'fields:',
      '  - id: name',
      '    type: text',
      '    label: "Name: full"',
      'name:   Messy',
      'description: Out of order keys',
      'formatVersion: 1',
      '---',
      'Dear {{name}},',
      '',
    ].join('\n');
    const once = serializeTemplate(parseOk(messy));
    expect(serializeTemplate(parseOk(once))).toBe(once);
    expect(parseOk(once)).toEqual(parseOk(messy));
    expect(once).toMatchInlineSnapshot(`
      "---
      formatVersion: 1
      name: Messy
      description: Out of order keys
      subject: "Hi {{name}}"
      fields:
        - { id: name, type: text, label: "Name: full" }
      ---
      Dear {{name}},
      "
    `);
  });

  it('round-trips values that need YAML quoting', () => {
    const template: Template = {
      formatVersion: 1,
      name: '#1 report: "quoted", yes',
      subject: '{{a}}',
      fields: [{ id: 'a', type: 'text', label: '- [x] {weird}, label' }],
      body: '---\nnot a fence issue\n',
    };
    expect(parseOk(serializeTemplate(template))).toEqual(template);
  });
});

describe('parseTemplate errors', () => {
  const header = (yaml: string) => `---\nformatVersion: 1\nname: N\nsubject: S\n${yaml}---\nBody\n`;

  it('locates a missing required key', () => {
    expect(issuesOf('---\nformatVersion: 1\nsubject: S\n---\n')).toEqual([
      { path: 'name', message: 'is required', line: 2 },
    ]);
  });

  it('locates an invalid field id with its line', () => {
    const issues = issuesOf(
      header('fields:\n  - { id: ok, type: text }\n  - { id: 2bad, type: text }\n'),
    );
    expect(issues).toEqual([
      { path: 'fields[1].id', message: expect.stringContaining('must start with'), line: 7 },
    ]);
  });

  it('flags a missing field type', () => {
    expect(issuesOf(header('fields:\n  - id: a\n'))).toEqual([
      { path: 'fields[0].type', message: 'is required', line: 6 },
    ]);
  });

  it('flags duplicate field ids', () => {
    const issues = issuesOf(
      header('fields:\n  - { id: a, type: text }\n  - { id: a, type: list }\n'),
    );
    expect(issues).toEqual([
      { path: 'fields[1].id', message: '"a" is already used by another field', line: 7 },
    ]);
  });

  it('flags unknown properties such as typos', () => {
    const issues = issuesOf(header('fields:\n  - { id: a, type: text, optinal: true }\n'));
    expect(issues).toEqual([
      { path: 'fields[0].optinal', message: 'is not a known property', line: 6 },
    ]);
  });

  it('reports wrong value types', () => {
    expect(issuesOf(header('fields:\n  - { id: a, type: text, optional: maybe }\n'))).toEqual([
      { path: 'fields[0].optional', message: 'must be of type boolean', line: 6 },
    ]);
  });

  it('reports YAML syntax errors with a line', () => {
    const issues = issuesOf('---\nformatVersion: 1\nname: [unclosed\nsubject: S\n---\n');
    expect(issues[0]).toMatchObject({ path: '', message: expect.stringContaining('invalid YAML') });
    expect(issues[0]?.line).toBeGreaterThanOrEqual(3);
  });

  it('reports duplicate YAML keys', () => {
    const issues = issuesOf('---\nformatVersion: 1\nname: A\nname: B\nsubject: S\n---\n');
    expect(issues[0]).toMatchObject({ message: expect.stringContaining('invalid YAML'), line: 4 });
  });

  it('rejects files from a newer format version', () => {
    expect(issuesOf('---\nformatVersion: 9\nname: N\nsubject: S\n---\n')).toEqual([
      { path: 'formatVersion', message: expect.stringContaining('newer'), line: 2 },
    ]);
  });

  it('rejects files without frontmatter', () => {
    expect(issuesOf('Hello')).toEqual([
      { path: '', message: expect.stringContaining('must start with'), line: 1 },
    ]);
  });

  it('formats issues as readable lines', () => {
    expect(formatIssues(issuesOf('---\nformatVersion: 1\nsubject: S\n---\n'))).toBe(
      'line 2: name is required',
    );
  });
});

describe('locale and select options', () => {
  const source = [
    '---',
    'formatVersion: 1',
    'name: Reminder',
    'locale: fr-FR',
    'subject: Hi',
    'fields:',
    '  - { id: due, type: date }',
    '  - { id: tone, type: select, label: Tone, options: [ Friendly, "Firm: final notice" ] }',
    '---',
    'Body',
    '',
  ].join('\n');

  it('round-trips in canonical form', () => {
    const parsed = parseTemplate(source);
    expect(parsed).toMatchObject({
      ok: true,
      value: {
        locale: 'fr-FR',
        fields: [
          { id: 'due', type: 'date' },
          { id: 'tone', type: 'select', options: ['Friendly', 'Firm: final notice'] },
        ],
      },
    });
    expect(parsed.ok && serializeTemplate(parsed.value)).toBe(source);
  });

  it('rejects an invalid locale and empty options', () => {
    const bad = source.replace('fr-FR', 'french!').replace('[ Friendly, ', '[ " ", ');
    expect(formatIssues(issuesOf(bad)).split('\n')).toEqual([
      'line 4: locale must be a language tag such as "en-US" or "fr-FR"',
      'line 8: fields[1].options[0] must not be empty',
    ]);
  });
});

describe('repeat fields', () => {
  const source = [
    '---',
    'formatVersion: 1',
    'name: Projects',
    'subject: Status',
    'fields:',
    '  - { id: client, type: text }',
    '  - id: projects',
    '    type: repeat',
    '    label: Projects',
    '    fields:',
    '      - { id: name, type: text }',
    '      - { id: status, type: select, options: [ On track, Late ] }',
    '---',
    'Body',
    '',
  ].join('\n');

  it('round-trips in canonical form (block item, flow sub-fields)', () => {
    const parsed = parseTemplate(source);
    expect(parsed.ok && parsed.value.fields[1]).toEqual({
      id: 'projects',
      type: 'repeat',
      label: 'Projects',
      fields: [
        { id: 'name', type: 'text' },
        { id: 'status', type: 'select', options: ['On track', 'Late'] },
      ],
    });
    expect(parsed.ok && serializeTemplate(parsed.value)).toBe(source);
  });

  it('locates errors in sub-fields', () => {
    const bad = source.replace('{ id: name, type: text }', '{ id: name, type: text, labl: X }');
    expect(formatIssues(issuesOf(bad))).toBe(
      'line 11: fields[1].fields[0].labl is not a known property',
    );
  });
});
