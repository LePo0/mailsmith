// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { formatIssues } from '../format/issues';
import type { Template } from '../format/schemas';
import { parseTemplate } from '../format/template';
import { render, type RenderedEmail } from './render';
import { sanitize } from './sanitize';
import { readRepoFile } from '../test/fixtures';

const fixture = (() => {
  const result = parseTemplate(readRepoFile('templates/weekly-report.md'));
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
})();

const values = {
  client: 'ACME & Sons',
  project: 'Website',
  week: '49',
  done: ['Homepage redesign', 'Fixed <script> injection', ''],
  blockers: 'Waiting for logo files\nfrom marketing',
};

const brand = {
  primary: '#0b5394',
  accent: '#e69138',
  logo: 'https://example.com/logo.png',
  font: "Georgia, 'Times New Roman', serif",
  signature: '**Jane Doe**\nProject manager',
};

function renderOk(...args: Parameters<typeof render>): RenderedEmail {
  const result = render(...args);
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
}

describe('render (weekly-report fixture)', () => {
  it('shows "Planned next week" only when filled', () => {
    expect(renderOk(fixture, values).text).not.toContain('Planned next week');
    const email = renderOk(fixture, { ...values, next: ['Launch', ' '] });
    expect(email.text).toContain('Planned next week\n\n- Launch');
    expect(email.html).toMatch(/Planned next week[\s\S]*<li[^>]*>Launch<\/li>/);
  });

  it('renders subject, html and text with the default theme and a brand', () => {
    const email = renderOk(fixture, values, undefined, brand);
    expect(email.subject).toBe('Weekly report 49 – Website');
    expect(email.html).toMatchSnapshot();
    expect(email.text).toMatchSnapshot();
  });

  it('renders without a brand (theme defaults) and without optional fields', () => {
    const email = renderOk(fixture, { ...values, blockers: '' });
    expect(email.html).toMatchSnapshot();
    expect(email.text).not.toContain('Attention points');
    expect(email.html).not.toContain('<img');
  });

  it('inlines CSS and removes <style>', () => {
    const { html } = renderOk(fixture, values, undefined, brand);
    expect(html).not.toContain('<style');
    expect(html).toMatch(/<p style="margin: 0 0 12px 0; font-family: Georgia/);
    expect(html).toContain('border-top: 4px solid #0b5394');
  });

  it('escapes user values in html and keeps them readable in text', () => {
    const email = renderOk(fixture, values, undefined, brand);
    expect(email.html).toContain('Fixed &lt;script&gt; injection');
    expect(email.html).toContain('ACME &amp; Sons');
    expect(email.text).toContain('Hello ACME & Sons,');
    expect(email.text).toContain('- Fixed <script> injection');
  });

  it('reports missing required values unless partial', () => {
    const result = render(fixture, {});
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.issues.map((i) => i.path)).toEqual(['client', 'project', 'week', 'done']);
    expect(render(fixture, {}, undefined, undefined, { partial: true }).ok).toBe(true);
  });
});

describe('render security', () => {
  const evil: Template = {
    formatVersion: 1,
    name: 'Evil',
    subject: 'x',
    fields: [{ id: 'a', type: 'text' }],
    body: [
      'Hi {{a}}',
      '',
      '<img src=x onerror="alert(1)"><script>alert(2)</script>[link](javascript:alert(3))',
      '<iframe src="https://e.com"></iframe>',
    ].join('\n'),
  };

  it('strips scripts, event handlers, javascript: URLs and iframes', () => {
    const { html } = renderOk(evil, { a: '<svg onload=alert(4)>' });
    expect(html).not.toMatch(/<script|<iframe|javascript:/i);
    expect(html).not.toMatch(/<[^>]*\son\w+=/i); // no event handler attribute on any tag
    expect(html).toContain('<a style="color: #2563eb;">link</a>'); // href dropped
    expect(html).toContain('&lt;svg onload=alert(4)&gt;');
  });

  it('reports template errors instead of throwing', () => {
    const result = render({ ...evil, body: '{{#each}}' }, { a: 'x' });
    expect(result.ok).toBe(false);
  });
});

describe('sanitize', () => {
  it('keeps email layout markup and inline styles', () => {
    const html =
      '<table role="presentation" width="600"><tr><td style="color: red">x</td></tr></table>';
    expect(sanitize(html)).toBe(
      html.replace('<tr>', '<tbody><tr>').replace('</tr>', '</tr></tbody>'),
    );
  });
});

describe('render with date, number and select fields', () => {
  const template = (locale?: string): Template => ({
    formatVersion: 1,
    name: 'Invoice reminder',
    ...(locale && { locale }),
    subject: 'Invoice due {{due}}',
    fields: [
      { id: 'due', type: 'date' },
      { id: 'amount', type: 'number' },
      { id: 'tone', type: 'select', options: ['Friendly', 'Firm'] },
      { id: 'late', type: 'number', optional: true },
    ],
    body: 'Amount: {{amount}} ({{tone}}), due {{field "due"}}.{{#if late}} Late: {{late}} days.{{/if}}\n',
  });
  const values = { due: '2026-12-04', amount: 1234.5, tone: 'Firm', late: 0 };

  it('formats dates and numbers in English by default', () => {
    const email = renderOk(template(), values);
    expect(email.subject).toBe('Invoice due December 4, 2026');
    expect(email.text).toBe('Amount: 1,234.5 (Firm), due December 4, 2026. Late: 0 days.');
    expect(email.html).toContain('Amount: 1,234.5 (Firm), due December 4, 2026.');
  });

  it('uses the template locale', () => {
    const email = renderOk(template('fr-FR'), values);
    expect(email.subject).toBe('Invoice due 4 décembre 2026');
    expect(email.text).toContain('Amount: 1 234,5 (Firm)');
  });

  it('treats empty dates and numbers as falsy in {{#if}}', () => {
    expect(renderOk(template(), { ...values, late: null }).text).not.toContain('Late');
  });
});

describe('render with a repeat field', () => {
  const template: Template = {
    formatVersion: 1,
    name: 'Projects',
    locale: 'fr-FR',
    subject: 'Status',
    fields: [
      {
        id: 'projects',
        type: 'repeat',
        label: 'Projects',
        fields: [
          { id: 'name', type: 'text' },
          { id: 'due', type: 'date', optional: true },
          { id: 'tasks', type: 'list', optional: true },
        ],
      },
    ],
    body: '{{#each projects}}\n**{{name}}**{{#if due}} (due {{due}}){{/if}}\n{{#each tasks}}\n- {{this}}\n{{/each}}\n\n{{/each}}\n',
  };
  const values = {
    projects: [
      { name: 'Site <b>v2</b>', due: '2026-12-04', tasks: ['Design', ''] },
      { name: '', due: '', tasks: [] },
      { name: 'App', due: '', tasks: [] },
    ],
  };

  it('loops over filled items with escaped, formatted sub-values', () => {
    const email = renderOk(template, values);
    expect(email.text).toBe('Site <b>v2</b> (due 4 décembre 2026)\n\n- Design\n\nApp');
    expect(email.html).toContain(
      '<strong>Site &lt;b&gt;v2&lt;/b&gt;</strong> (due 4 décembre 2026)',
    );
    expect(email.html).toMatch(/<li[^>]*>Design<\/li>/);
    expect(email.html).not.toContain('<b>v2');
  });

  it('reports a required sub-field left empty in a filled item', () => {
    const result = render(template, { projects: [{ name: '', due: '2026-12-04' }] });
    expect(result).toMatchObject({
      ok: false,
      issues: [{ path: 'projects[0].name', message: 'is required' }],
    });
  });
});
