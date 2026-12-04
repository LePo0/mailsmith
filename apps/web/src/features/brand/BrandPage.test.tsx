import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brandRepo } from '@/db';
import { renderApp } from '@/test/renderApp';

async function openBrand() {
  const app = await renderApp('/brand');
  await screen.findByLabelText('Primary color');
  return app;
}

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
      expect(await brandRepo(db).get()).toEqual({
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
    expect(await brandRepo(db).get()).toEqual({});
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
      expect((await brandRepo(db).get()).logo).toBe('data:image/png;base64,AQID'),
    );

    await user.upload(
      screen.getByLabelText('Logo image file'),
      new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }),
    );
    expect(screen.getByText('Use a PNG, JPEG, GIF or WebP image.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove the logo' }));
    await waitFor(async () => expect((await brandRepo(db).get()).logo).toBeUndefined());
  });

  it('shows the same brand in both built-in themes', async () => {
    const user = userEvent.setup();
    await renderApp('/brand', {
      setup: (db) => brandRepo(db).save({ primary: '#ff0000', logo: 'https://acme.test/logo.png' }),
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
});
