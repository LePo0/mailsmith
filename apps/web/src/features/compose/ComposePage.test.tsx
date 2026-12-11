import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from '@/app/routes';
import {
  BUILT_IN_TEMPLATE_IDS,
  brandsRepo,
  BUILT_IN_THEME_IDS,
  DbProvider,
  draftsRepo,
  preferencesRepo,
  templatesRepo,
  type MailsmithDb,
} from '@/db';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase } from '@/test/db';
import { AUTOSAVE_DELAY_MS } from './useDraftValues';

const templateId = BUILT_IN_TEMPLATE_IDS.weeklyReport;
const composePath = `/compose/${encodeURIComponent(templateId)}`;

class FakeClipboardItem {
  constructor(readonly items: Record<string, Blob>) {}
}

async function setup({ path = composePath, db }: { path?: string; db?: MailsmithDb } = {}) {
  const user = userEvent.setup();
  // After userEvent.setup(), which installs its own clipboard stub.
  const clipboard = {
    write: vi.fn(async (_items: unknown[]) => {}),
    writeText: vi.fn(async (_text: string) => {}),
  };
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
  vi.stubGlobal('ClipboardItem', FakeClipboardItem);

  const database = db ?? createTestDatabase();
  await seedDatabase(database);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(
    <DbProvider db={database}>
      <RouterProvider router={router} />
    </DbProvider>,
  );
  return { user, clipboard, db: database, router, view };
}

async function fillReport(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Client name'), 'ACME & Sons');
  await user.type(screen.getByLabelText('Project'), 'Website');
  await user.type(screen.getByLabelText('Week'), '49');
  await user.type(screen.getByLabelText('Done this week'), 'Homepage{Enter}Contact form');
}

const previewHtml = () => screen.getByTitle('Email preview').getAttribute('srcdoc') ?? '';

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'share');
});

describe('ComposePage', () => {
  it('generates the form from the template fields', async () => {
    await setup();
    expect(await screen.findByLabelText('Client name')).toBeRequired();
    expect(screen.getByLabelText('Project')).toBeRequired();
    expect(screen.getByLabelText('Done this week')).toHaveAccessibleDescription(
      'One item per line.',
    );
    expect(screen.getByLabelText(/Blockers/)).not.toBeRequired();
    expect(screen.getAllByText('(optional)')).toHaveLength(2);
  });

  it('updates the subject and the sanitized preview live', async () => {
    const { user } = await setup();
    await fillReport(user);
    await waitFor(() =>
      expect(screen.getByTestId('compose-subject')).toHaveTextContent('Weekly report 49 – Website'),
    );
    await waitFor(() => expect(previewHtml()).toContain('Hello ACME &amp; Sons,'));
    expect(previewHtml()).toContain(
      '<li style="margin: 0 0 4px 0; font-family: Arial, Helvetica, sans-serif;">Contact form</li>',
    );
    expect(screen.getByTitle('Email preview')).toHaveAttribute(
      'sandbox',
      'allow-same-origin allow-popups',
    );
  });

  it('autosaves values and restores them on the next visit', async () => {
    const db = createTestDatabase();
    const first = await setup({ db });
    await first.user.type(await screen.findByLabelText('Client name'), 'ACME');
    await waitFor(
      async () => expect(await draftsRepo(db).get(templateId)).toEqual({ client: 'ACME' }),
      {
        timeout: AUTOSAVE_DELAY_MS * 5,
      },
    );
    first.view.unmount();

    await setup({ db });
    expect(await screen.findByLabelText('Client name')).toHaveValue('ACME');
  });

  it('does not copy while required fields are empty, and points to them', async () => {
    const { user, clipboard } = await setup();
    await screen.findByLabelText('Client name');
    const [copy] = screen.getAllByRole('button', { name: 'Copy' });
    await user.click(copy!);

    expect(clipboard.write).not.toHaveBeenCalled();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Fill in the required fields first.',
    );
    expect(screen.getByLabelText('Client name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Client name')).toHaveFocus();
    expect(screen.getAllByText('Required')).toHaveLength(4);
  });

  it('copies the email as rich HTML plus plain text', async () => {
    const { user, clipboard } = await setup();
    await fillReport(user);
    const [copy] = screen.getAllByRole('button', { name: 'Copy' });
    await user.click(copy!);

    expect(clipboard.write).toHaveBeenCalledOnce();
    const item = clipboard.write.mock.calls[0]![0][0] as FakeClipboardItem;
    const html = await item.items['text/html']!.text();
    const text = await item.items['text/plain']!.text();
    expect(html).toContain('border-top: 4px solid #1f2937');
    expect(html).not.toContain('<style');
    expect(text).toBe('Hello ACME & Sons,\n\nDone this week\n\n- Homepage\n- Contact form');
    expect(await screen.findByRole('status')).toHaveTextContent('Email copied.');
  });

  it('renders and copies with the theme picked next to the preview', async () => {
    const { user, clipboard, db } = await setup();
    await fillReport(user);
    await user.selectOptions(await screen.findByLabelText('Theme'), 'Header banner');
    await waitFor(() => expect(previewHtml()).toContain('bgcolor="#1f2937"'));
    expect(await preferencesRepo(db).getThemeId()).toBe(BUILT_IN_THEME_IDS.headerBanner);

    const [copy] = screen.getAllByRole('button', { name: 'Copy' });
    await user.click(copy!);
    const item = clipboard.write.mock.calls[0]![0][0] as FakeClipboardItem;
    expect(await item.items['text/html']!.text()).toContain('bgcolor="#1f2937"');
  });

  it('copies with Ctrl/Cmd+Enter, and plain text with Ctrl/Cmd+Shift+Enter', async () => {
    const { user, clipboard } = await setup();
    await fillReport(user);
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(clipboard.write).toHaveBeenCalledOnce();
    await user.keyboard('{Meta>}{Shift>}{Enter}{/Shift}{/Meta}');
    expect(clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining('Hello ACME & Sons'));
    expect(screen.getAllByRole('button', { name: 'Copy' })[0]).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+Enter Meta+Enter',
    );
  });

  it('copies the subject', async () => {
    const { user, clipboard } = await setup();
    await fillReport(user);
    await user.click(screen.getByRole('button', { name: 'Copy subject' }));
    expect(clipboard.writeText).toHaveBeenCalledWith('Weekly report 49 – Website');
  });

  it('offers Share in the mobile action bar when the browser supports it', async () => {
    const share = vi.fn(async (_data: ShareData) => {});
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    const { user } = await setup();
    await fillReport(user);
    const [shareButton] = screen.getAllByRole('button', { name: 'Share' });
    await user.click(shareButton!);
    expect(share).toHaveBeenCalledWith({
      title: 'Weekly report 49 – Website',
      text: expect.stringContaining('- Contact form'),
    });
  });

  it('falls back to "Copy text" in the action bar without Share', async () => {
    await setup();
    await screen.findByLabelText('Client name');
    expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Copy text' }).length).toBeGreaterThan(0);
  });

  it('clears the fields and the draft', async () => {
    vi.stubGlobal('confirm', () => true);
    const { user, db } = await setup();
    await user.type(await screen.findByLabelText('Client name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Clear fields' }));
    expect(screen.getByLabelText('Client name')).toHaveValue('');
    expect(await draftsRepo(db).get(templateId)).toBeUndefined();
  });

  it('lets the user pick a template when none is selected', async () => {
    const { user, router } = await setup({ path: '/compose' });
    const list = await screen.findByRole('list');
    await user.click(within(list).getByRole('link', { name: /Weekly client report/ }));
    expect(router.state.location.pathname).toBe(composePath);
  });
});

describe('ComposePage with date, number and select fields', () => {
  const invoice = {
    formatVersion: 1 as const,
    name: 'Invoice reminder',
    locale: 'fr-FR',
    subject: 'Facture {{amount}} € – {{due}}',
    fields: [
      { id: 'due', type: 'date', label: 'Due date' },
      { id: 'amount', type: 'number', label: 'Amount' },
      { id: 'tone', type: 'select', label: 'Tone', options: ['Friendly', 'Firm'] },
    ],
    body: 'Ton : {{tone}}\n',
  };

  async function setupInvoice(draft?: Record<string, unknown>) {
    const db = createTestDatabase();
    await seedDatabase(db);
    await templatesRepo(db).save(invoice, { id: 'invoice', builtIn: false });
    if (draft) await draftsRepo(db).save('invoice', draft);
    return setup({ path: '/compose/invoice', db });
  }

  it('renders native inputs and formats values with the template locale', async () => {
    const { user } = await setupInvoice();
    const due = await screen.findByLabelText('Due date');
    expect(due).toHaveAttribute('type', 'date');
    expect(screen.getByLabelText('Amount')).toHaveAttribute('inputmode', 'decimal');

    await user.type(due, '2026-12-04');
    await user.type(screen.getByLabelText('Amount'), '1234.5');
    await user.selectOptions(screen.getByLabelText('Tone'), 'Firm');

    await waitFor(() =>
      expect(screen.getByTestId('compose-subject')).toHaveTextContent(
        'Facture 1 234,5 € – 4 décembre 2026',
      ),
    );
    expect(previewHtml()).toContain('Ton : Firm');
  });

  it('shows stale draft values (wrong type, removed option) as empty', async () => {
    await setupInvoice({ due: 'next Monday', amount: '12', tone: 'Angry' });
    expect(await screen.findByLabelText('Due date')).toHaveValue('');
    expect(screen.getByLabelText('Amount')).toHaveValue(null);
    expect(screen.getByLabelText('Tone')).toHaveValue('');
  });
});

describe('ComposePage brand picker', () => {
  it('is hidden with one brand and switches the preview between brands', async () => {
    const db = createTestDatabase();
    await brandsRepo(db).create('ACME', { primary: '#aa0000', signature: 'Jane, ACME' });
    await setup({ db });
    await screen.findByLabelText('Client name');
    expect(screen.queryByLabelText('Brand')).toBeNull();

    await brandsRepo(db).create('Globex', { primary: '#00bb00', signature: 'Jane, Globex' });
    const picker = await screen.findByLabelText('Brand');
    await waitFor(() => expect(previewHtml()).toContain('Jane, ACME'));
    await userEvent.selectOptions(picker, 'Globex');
    await waitFor(() => expect(previewHtml()).toContain('Jane, Globex'));
    expect(previewHtml()).toContain('#00bb00');
    expect(await preferencesRepo(db).getBrandId()).not.toBe('default');
  });

  it('fills repeatable sections item by item', async () => {
    const { user, clipboard } = await setup({
      path: `/compose/${encodeURIComponent(BUILT_IN_TEMPLATE_IDS.projectStatus)}`,
    });
    await user.type(await screen.findByLabelText('Recipient name'), 'Ada');
    await user.type(screen.getByLabelText('Period'), 'week 49');
    const first = screen.getByRole('group', { name: 'Projects 1' });
    await user.type(within(first).getByLabelText('Project'), 'Website');

    // A started item with required sub-fields left empty blocks the copy.
    const [copy] = screen.getAllByRole('button', { name: 'Copy' });
    await user.click(copy!);
    expect(clipboard.write).not.toHaveBeenCalled();
    expect(
      await screen.findByText('Fill in the required fields of each item.'),
    ).toBeInTheDocument();
    expect(within(first).getByLabelText('Status')).toHaveAttribute('aria-invalid', 'true');

    await user.selectOptions(within(first).getByLabelText('Status'), 'On track');
    await user.type(within(first).getByLabelText('Progress'), 'Homepage live');
    await user.click(screen.getByRole('button', { name: 'Add to Projects' }));
    const second = screen.getByRole('group', { name: 'Projects 2' });
    await user.type(within(second).getByLabelText('Project'), 'App <beta>');
    await user.selectOptions(within(second).getByLabelText('Status'), 'Late');
    await user.type(within(second).getByLabelText('Progress'), 'Login');
    await user.click(screen.getByRole('button', { name: 'Move Projects 2 up' }));

    await waitFor(() => expect(previewHtml()).toContain('App &lt;beta&gt;'));
    const html = previewHtml();
    expect(html.indexOf('App &lt;beta&gt;')).toBeLessThan(html.indexOf('Website'));
    expect(screen.queryByText('Fill in the required fields of each item.')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Remove Projects 1' }));
    await waitFor(() => expect(previewHtml()).not.toContain('App &lt;beta&gt;'));
    expect(previewHtml()).toContain('Website');
  });

  it('caps the email width with the slider, remembers it, and copies it', async () => {
    const { user, clipboard, db } = await setup();
    const slider = await screen.findByRole('slider', { name: 'Width' });
    expect(slider).toHaveAttribute('aria-valuetext', 'Full width');
    expect(previewHtml()).not.toContain('max-width: 700px');

    fireEvent.change(slider, { target: { value: '700' } });
    expect(slider).toHaveAttribute('aria-valuetext', '700 px');
    await waitFor(() => expect(previewHtml()).toContain('max-width: 700px'));
    expect(await preferencesRepo(db).getEmailWidth()).toBe(700);

    await fillReport(user);
    const [copy] = screen.getAllByRole('button', { name: 'Copy' });
    await user.click(copy!);
    const item = clipboard.write.mock.calls[0]![0][0] as FakeClipboardItem;
    expect(await item.items['text/html']!.text()).toContain('max-width: 700px');

    // Back to full width: the preference is cleared.
    fireEvent.change(slider, { target: { value: '1050' } });
    await waitFor(async () => expect(await preferencesRepo(db).getEmailWidth()).toBeUndefined());
    expect(slider).toHaveAttribute('aria-valuetext', 'Full width');
  });
});
