import { fromForm, readLogoFile, toForm } from './brandForm';

const empty = toForm({});

describe('brand form', () => {
  it('drops empty values so theme defaults apply', () => {
    expect(fromForm({ ...empty, primary: ' #ff0000 ', signature: '  ' })).toEqual({
      ok: true,
      brand: { primary: '#ff0000' },
    });
  });

  it('keeps the signature as typed and round-trips', () => {
    const brand = { accent: '#00ff00', logo: 'https://x.test/l.png', signature: 'Jane\n**ACME**' };
    expect(fromForm(toForm(brand))).toEqual({ ok: true, brand });
  });

  it('lists invalid fields', () => {
    expect(
      fromForm({ ...empty, primary: 'red', logo: 'http://x.test/l.png', font: 'Arial"' }),
    ).toEqual({ ok: false, invalid: ['primary', 'logo', 'font'] });
  });
});

describe('readLogoFile', () => {
  it('reads small images as data URIs', async () => {
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'l.png', { type: 'image/png' });
    expect(await readLogoFile(file)).toEqual({
      ok: true,
      dataUri: 'data:image/png;base64,iVBORw==',
    });
  });

  it('rejects other types and large files', async () => {
    expect(await readLogoFile(new File(['<svg/>'], 'l.svg', { type: 'image/svg+xml' }))).toEqual({
      ok: false,
      error: 'type',
    });
    const big = new File([new Uint8Array(300 * 1024)], 'l.png', { type: 'image/png' });
    expect(await readLogoFile(big)).toEqual({ ok: false, error: 'size' });
  });
});
