import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BUILT_IN_TEMPLATE_IDS, templatesRepo } from '@/db';
import type * as FilesModule from '@/lib/files';
import { saveFile } from '@/lib/files';
import { renderApp } from '@/test/renderApp';

// CodeMirror needs layout APIs jsdom lacks: a textarea stands in for it.
vi.mock('./CodeEditor', () => ({
  CodeEditor: ({
    value,
    onChange,
    labelledBy,
  }: {
    value: string;
    onChange(value: string): void;
    labelledBy: string;
  }) => (
    <textarea
      aria-labelledby={labelledBy}
      defaultValue={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

vi.mock('@/lib/files', async (importOriginal) => ({
  ...(await importOriginal<typeof FilesModule>()),
  saveFile: vi.fn(async () => 'downloaded'),
}));

const weekly = `/editor/${encodeURIComponent(BUILT_IN_TEMPLATE_IDS.weeklyReport)}`;

beforeEach(() => {
  vi.mocked(saveFile).mockClear();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

async function openEditor(path = weekly) {
  const app = await renderApp(path);
  await screen.findByRole('heading', { name: 'Details' });
  return app;
}

describe('Template editor', () => {
  it('creates a template, exports it, and re-imports an identical copy', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'New template' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/editor\/.+/));
    await screen.findByRole('heading', { name: 'Details' });

    // Long values are pasted: typing them key by key is slow on CI runners.
    await user.clear(screen.getByLabelText('Name'));
    await user.paste('Invoice reminder');
    await user.click(screen.getByLabelText('Description (optional)'));
    await user.paste('Polite nudge');
    await user.click(screen.getByRole('button', { name: 'Add a field' }));
    const fields = screen.getAllByRole('group', { name: /^Field / });
    const added = fields[fields.length - 1]!;
    await user.clear(within(added).getByLabelText('Id (used in the body)'));
    await user.type(within(added).getByLabelText('Id (used in the body)'), 'invoices');
    await user.selectOptions(within(added).getByLabelText('Type'), 'list');
    await user.click(within(added).getByLabelText('Label'));
    await user.paste('Open invoices');
    await user.click(within(added).getByLabelText('Optional'));
    await user.click(screen.getByRole('button', { name: 'Move Open invoices up' }));
    const body = screen.getByRole('textbox', { name: 'Body' });
    await user.clear(body);
    await user.paste('Dear {{name}},\n\n{{field "invoices"}}');

    expect(screen.getByText('Unsaved changes.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Template saved.')).toBeInTheDocument();

    const id = decodeURIComponent(router.state.location.pathname.split('/')[2]!);
    const saved = (await templatesRepo(db).get(id))!.template;
    expect(saved).toEqual({
      formatVersion: 1,
      name: 'Invoice reminder',
      description: 'Polite nudge',
      subject: '{{subject}}',
      fields: [
        { id: 'subject', type: 'text' },
        { id: 'name', type: 'text' },
        { id: 'invoices', type: 'list', label: 'Open invoices', optional: true },
        { id: 'message', type: 'textarea' },
      ],
      body: 'Dear {{name}},\n\n{{field "invoices"}}',
    });

    await user.click(screen.getByRole('button', { name: 'Export .md' }));
    const exported = vi.mocked(saveFile).mock.calls[0]![0];
    expect(exported.name).toBe('invoice-reminder.md');

    // Back in the library, import the exported file.
    await act(() => router.navigate('/'));
    await user.upload(await screen.findByLabelText('Template files to import'), exported);
    expect(await screen.findByText('1 template imported.')).toBeInTheDocument();
    const copies = (await templatesRepo(db).list()).filter(
      (r) => r.template.name === 'Invoice reminder',
    );
    expect(copies).toHaveLength(2);
    expect(copies[0]!.template).toEqual(copies[1]!.template);
  });

  it('shows validation errors and does not save', async () => {
    const user = userEvent.setup();
    const { db } = await openEditor();
    const [first] = screen.getAllByRole('group', { name: /^Field / });
    await user.clear(within(first!).getByLabelText('Id (used in the body)'));
    await user.type(within(first!).getByLabelText('Id (used in the body)'), 'project');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Fix the errors in the template first.')).toBeInTheDocument();
    const [issues] = screen.getAllByRole('alert');
    expect(issues).toHaveTextContent('fields[1].id "project" is already used by another field');
    expect(
      (await templatesRepo(db).get(BUILT_IN_TEMPLATE_IDS.weeklyReport))!.template.fields[0]!.id,
    ).toBe('client');
  });

  it('previews the draft with sample values', async () => {
    const user = userEvent.setup();
    await openEditor();
    const frame = await screen.findByTitle('Email preview');
    await waitFor(() =>
      expect(frame).toHaveAttribute('srcdoc', expect.stringContaining('[Client name]')),
    );
    await user.type(screen.getByRole('textbox', { name: 'Body' }), '{{{{oops}}');
    expect(await screen.findByText('The preview cannot be shown:')).toBeInTheDocument();
  });

  it('edits the sub-fields of a repeat field', async () => {
    const user = userEvent.setup();
    const { db } = await openEditor(
      `/editor/${encodeURIComponent(BUILT_IN_TEMPLATE_IDS.projectStatus)}`,
    );
    const subFields = screen.getByRole('group', { name: 'Fields of each Projects item' });
    // Repeat fields cannot be nested.
    const [firstSub] = within(subFields).getAllByRole('group', { name: /^Field / });
    expect(
      within(within(firstSub!).getByLabelText('Type')).queryByRole('option', {
        name: 'Repeatable section',
      }),
    ).toBeNull();

    await user.click(within(subFields).getByRole('button', { name: 'Add a field' }));
    const subs = within(subFields).getAllByRole('group', { name: /^Field / });
    const added = subs[subs.length - 1]!;
    await user.clear(within(added).getByLabelText('Id (used in the body)'));
    await user.type(within(added).getByLabelText('Id (used in the body)'), 'owner');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Template saved.')).toBeInTheDocument();

    const saved = (await templatesRepo(db).get(BUILT_IN_TEMPLATE_IDS.projectStatus))!.template;
    expect(saved.fields.find((f) => f.id === 'projects')!.fields!.map((f) => f.id)).toEqual([
      'name',
      'status',
      'progress',
      'next',
      'owner',
    ]);
  });

  it('duplicates and deletes templates', async () => {
    const user = userEvent.setup();
    const { db, router } = await openEditor();
    await user.click(screen.getByRole('button', { name: 'Duplicate' }));
    expect(
      await screen.findByRole('heading', { name: 'Weekly client report (copy)' }),
    ).toBeInTheDocument();
    expect(await templatesRepo(db).list()).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect((await templatesRepo(db).list()).map((r) => r.template.name)).toEqual([
      'Meeting follow-up',
      'Project status',
      'Weekly client report',
    ]);
  });

  it('saves with Ctrl/Cmd+S', async () => {
    const user = userEvent.setup();
    const { db } = await openEditor();
    await user.type(screen.getByLabelText('Name'), '!');
    await user.keyboard('{Control>}s{/Control}');
    expect(await screen.findByText('Template saved.')).toBeInTheDocument();
    expect((await templatesRepo(db).get(BUILT_IN_TEMPLATE_IDS.weeklyReport))!.template.name).toBe(
      'Weekly client report!',
    );
  });

  it('asks before leaving with unsaved changes', async () => {
    const user = userEvent.setup();
    const { router } = await openEditor();
    vi.mocked(window.confirm).mockReturnValue(false);
    await user.type(screen.getByLabelText('Name'), '!');
    const [nav] = screen.getAllByRole('navigation', { name: 'Main navigation' });
    await user.click(within(nav!).getByRole('link', { name: 'Library' }));
    expect(window.confirm).toHaveBeenCalledWith('Leave without saving your changes?');
    expect(router.state.location.pathname).toBe(weekly);
  });
});

describe('Library', () => {
  it('reports invalid imported files by name', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await user.upload(
      await screen.findByLabelText('Template files to import'),
      new File(['---\nformatVersion: 1\n---\n'], 'bad.md', { type: 'text/markdown' }),
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('1 file could not be imported:');
    expect(alert).toHaveTextContent('bad.md');
    expect(alert).toHaveTextContent('name is required');
  });

  it('exports and restores a backup', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Export backup (.zip)' }));
    await waitFor(() => expect(saveFile).toHaveBeenCalled());
    const backup = vi.mocked(saveFile).mock.calls[0]![0];
    expect(backup.name).toMatch(/^mailsmith-backup-\d{4}-\d{2}-\d{2}\.zip$/);

    await db.templates.clear();
    expect(await screen.findByText('No templates yet.')).toBeInTheDocument();
    await user.upload(screen.getByLabelText('Backup file to restore'), backup);
    expect(await screen.findByText('Backup restored (3 templates).')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Weekly client report' }),
    ).toBeInTheDocument();
  });
});

describe('Template editor: select options and locale', () => {
  it('edits options one per line and saves the locale', async () => {
    const user = userEvent.setup();
    const { db } = await openEditor();

    await user.click(screen.getByRole('button', { name: 'Add a field' }));
    const fields = screen.getAllByRole('group', { name: /^Field / });
    const added = fields[fields.length - 1]!;
    expect(within(added).queryByLabelText('Choices (one per line)')).toBeNull();
    await user.selectOptions(within(added).getByLabelText('Type'), 'select');
    await user.type(
      within(added).getByLabelText('Choices (one per line)'),
      ' Low {Enter}{Enter}High',
    );
    await user.selectOptions(
      screen.getByLabelText('Email language (for dates and numbers)'),
      'fr-FR',
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Template saved.')).toBeInTheDocument();

    const saved = (await templatesRepo(db).get(BUILT_IN_TEMPLATE_IDS.weeklyReport))!.template;
    expect(saved.locale).toBe('fr-FR');
    expect(saved.fields.at(-1)).toEqual({ id: 'field7', type: 'select', options: ['Low', 'High'] });
  });
});
