import en from './en.json';
import fr from './fr.json';

function keys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('translations', () => {
  it('fr and en have exactly the same keys', () => {
    expect(keys(fr).sort()).toEqual(keys(en).sort());
  });

  it('has no empty strings', () => {
    const values = (obj: unknown): string[] =>
      typeof obj === 'string' ? [obj] : Object.values(obj as object).flatMap(values);
    expect([...values(en), ...values(fr)].filter((v) => v.trim() === '')).toEqual([]);
  });
});
