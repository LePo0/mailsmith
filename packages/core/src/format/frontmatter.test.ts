import { describe, expect, it } from 'vitest';
import { joinFrontmatter, normalizeSource, splitFrontmatter } from './frontmatter';

describe('normalizeSource', () => {
  it('strips the BOM and converts CRLF / CR line endings', () => {
    expect(normalizeSource('\uFEFFa\r\nb\rc')).toBe('a\nb\nc');
  });
});

describe('splitFrontmatter', () => {
  it('splits YAML and keeps the body verbatim', () => {
    const result = splitFrontmatter('---\nname: x\n---\nHello\n\nBye\n');
    expect(result).toEqual({
      ok: true,
      value: { yaml: 'name: x', body: 'Hello\n\nBye\n', yamlFirstLine: 2 },
    });
  });

  it('accepts an empty body and an empty frontmatter', () => {
    expect(splitFrontmatter('---\n---\n')).toMatchObject({
      ok: true,
      value: { yaml: '', body: '' },
    });
  });

  it('only treats the first closing fence as the end of the frontmatter', () => {
    const result = splitFrontmatter('---\na: 1\n---\nbody\n---\nmore');
    expect(result).toMatchObject({ ok: true, value: { body: 'body\n---\nmore' } });
  });

  it('reports a missing opening fence', () => {
    expect(splitFrontmatter('name: x\n')).toMatchObject({
      ok: false,
      issue: { line: 1, message: expect.stringContaining('must start with') },
    });
  });

  it('reports a missing closing fence', () => {
    expect(splitFrontmatter('---\nname: x\n')).toMatchObject({
      ok: false,
      issue: { message: expect.stringContaining('no closing') },
    });
  });
});

describe('joinFrontmatter', () => {
  it('is the inverse of splitFrontmatter', () => {
    const source = joinFrontmatter('a: 1\n', 'body\n');
    expect(source).toBe('---\na: 1\n---\nbody\n');
    expect(splitFrontmatter(source)).toMatchObject({ ok: true, value: { body: 'body\n' } });
  });
});
