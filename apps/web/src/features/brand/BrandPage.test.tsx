import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brandsRepo, type MailsmithDb } from '@/db';
import { renderApp } from '@/test/renderApp';

async function openBrand() {
  const app = await renderApp('/brand');
  await screen.findByLabelText('Primary color');
  return app;
}

/** Settings of the first (selected) brand. */
const firstBrand = async (db: MailsmithDb) => (await brandsRepo(db).list())[0]?.brand ?? {};

const previewHtml = () => screen.getByTitle('Email preview').getAttribute('srcdoc') ?? '';

describe('Brand page', () => {
  it('autosaves valid values and updates the preview', async () => {
    const user = userEvent.setup();
    const { db } = await openBrand();
    await user.type(screen.getByLabelText('Primary color'), '#ff0000');
    await user.type(screen.getByLabelText('Logo'), 'https://acme.test/logo.png');
    await user.selectOptions(screen.getByLabelText('Font'), 'Georgia');
    await user.type(screen.getByLabelText('Signature'), 'Jane — ACME');

    await waitFor(async () =>
      expect(await firstBrand(db)).toEqual({
        primary: '#ff0000',
        logo: 'https://acme.test/logo.png',
        font: 'Georgia, serif',
        signature: 'Jane — ACME',
      }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Saved on this device.');
    await waitFor(() => expect(previewHtml()).toContain('#ff0000'));
    expect(previewHtml()).toContain('https://acme.test/logo.png');
    expect(previewHtml()).toContain('Jane — ACME');
  });

  it('flags invalid values and does not save them', async () => {
    const user = userEvent.setup();
    const { db } = await openBrand();
    await user.type(screen.getByLabelText('Primary color'), 'red');
    await user.type(screen.getByLabelText('Logo'), 'http://insecure.test/l.png');
    expect(screen.getByText('Enter a hex color such as #1a73e8.')).toBeInTheDocument();
    expect(screen.getByText('Enter an https:// URL.')).toBeInTheDocument();
    expect(screen.getByLabelText('Primary color')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Not saved');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(await firstBrand(db)).toEqual({});
  });

  it('uploads a logo as an embedded image, with a warning,', async () => {
    // applyAccept: false lets the test pick a file the input's `accept` would hide.
    const user = userEvent.setup({ applyAccept: false });
    const { db } = await renderApp('/brand');
    await user.upload(
      await screen.findByLabelText('Logo image file'),
      new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' }),
    );
    expect(await screen.findByText(/Gmail removes embedded images/)).toBeInTheDocument();
    expect(screen.getByLabelText('Logo')).toHaveValue('Uploaded image');
    await waitFor(async () =>
      expect((await firstBrand(db)).logo).toBe('data:image/png;base64,AQID'),
    );

    await user.upload(
      screen.getByLabelText('Logo image file'),
      new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }),
    );
    expect(screen.getByText('Use a PNG, JPEG, GIF or WebP image.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove the logo' }));
    await waitFor(async () => expect((await firstBrand(db)).logo).toBeUndefined());
  });

  it('shows the same brand in both built-in themes', async () => {
    const user = userEvent.setup();
    await renderApp('/brand', {
      setup: (db) =>
        brandsRepo(db).create('', { primary: '#ff0000', logo: 'https://acme.test/logo.png' }),
    });
    const theme = await screen.findByLabelText('Theme');
    for (const name of ['Minimal', 'Header banner']) {
      await user.selectOptions(theme, name);
      await waitFor(() => expect(previewHtml()).toContain('#ff0000'));
      expect(previewHtml()).toContain('https://acme.test/logo.png');
    }
    // Header banner: brand color as banner background.
    expect(previewHtml()).toMatch(/background-color: #ff0000/);
  });

  it('manages several brands: new, rename, switch, duplicate, delete', async () => {
    const user = userEvent.setup();
    const { db } = await openBrand();
    expect(screen.getByLabelText('Brand')).toHaveDisplayValue('My brand');
    expect(screen.getByRole('button', { name: 'Delete My brand' })).toBeDisabled();
    await user.type(screen.getByLabelText('Primary color'), '#ff0000');

    await user.click(screen.getByRole('button', { name: 'New brand' }));
    await waitFor(() => expect(screen.getByLabelText('Brand')).toHaveDisplayValue('Brand 2'));
    expect(await screen.findByLabelText('Primary color')).toHaveValue('');
    await user.clear(screen.getByLabelText('Brand name'));
    await user.type(screen.getByLabelText('Brand name'), 'Globex');
    await user.type(screen.getByLabelText('Primary color'), '#00ff00');

    await user.selectOptions(screen.getByLabelText('Brand'), 'My brand');
    await waitFor(async () =>
      expect(await screen.findByLabelText('Primary color')).toHaveValue('#ff0000'),
    );

    await waitFor(async () =>
      expect((await brandsRepo(db).list()).map((r) => [r.name, r.brand.primary])).toEqual([
        ['', '#ff0000'],
        ['Globex', '#00ff00'],
      ]),
    );

    await user.click(screen.getByRole('button', { name: 'Duplicate My brand' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Brand')).toHaveDisplayValue('My brand (copy)'),
    );
    expect(await screen.findByLabelText('Primary color')).toHaveValue('#ff0000');

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: 'Delete My brand (copy)' }));
    await waitFor(async () => expect(await brandsRepo(db).list()).toHaveLength(2));
  });
});
