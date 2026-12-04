import { describe, expect, it } from 'vitest';
import { markdownToHtml, toPlainText } from './markdown';

describe('markdownToHtml', () => {
  it('renders GFM with single newlines as line breaks', () => {
    expect(markdownToHtml('**a**\nb\n\n- x\n- y')).toBe(
      '<p><strong>a</strong><br>b</p>\n<ul>\n<li>x</li>\n<li>y</li>\n</ul>\n',
    );
  });
});

describe('toPlainText', () => {
  it('strips formatting and keeps structure', () => {
    const md = [
      '# Title',
      '',
      'Hello **Ann**, see [the doc](https://e.com) or [https://e.com](https://e.com).',
      'Line two',
      '',
      '- one',
      '- *two*',
      '',
      '1. first',
      '2. second',
      '',
      '> quoted',
      '',
      '---',
      '',
      'Tom &amp; Jerry \\*not bold\\* <b>html</b>',
    ].join('\n');
    expect(toPlainText(md)).toBe(
      [
        'Title',
        '',
        'Hello Ann, see the doc (https://e.com) or https://e.com.',
        'Line two',
        '',
        '- one',
        '- two',
        '',
        '1. first',
        '2. second',
        '',
        '> quoted',
        '',
        '----------',
        '',
        'Tom & Jerry *not bold* html',
      ].join('\n'),
    );
  });
});
