import { canShareText, copyEmail, copyText, mailtoUrl, shareEmail, type OutputEnv } from './output';

class FakeClipboardItem {
  constructor(readonly items: Record<string, Blob>) {}
}

const email = { subject: 'Weekly report – 49', html: '<p><b>Hi</b></p>', text: 'Hi' };

function clipboard() {
  return {
    write: vi.fn(async (_items: ClipboardItem[]) => {}),
    writeText: vi.fn(async (_text: string) => {}),
  };
}

describe('copyEmail', () => {
  it('writes text/html and text/plain', async () => {
    const cb = clipboard();
    const env: OutputEnv = {
      clipboard: cb,
      ClipboardItem: FakeClipboardItem as unknown as typeof ClipboardItem,
    };
    expect(await copyEmail(email, env)).toBe('rich');
    const item = cb.write.mock.calls[0]![0][0] as unknown as FakeClipboardItem;
    expect(Object.keys(item.items)).toEqual(['text/html', 'text/plain']);
    expect(await item.items['text/html']!.text()).toBe(email.html);
    expect(await item.items['text/plain']!.text()).toBe('Hi');
  });

  it('falls back to plain text when rich writes are unsupported or rejected', async () => {
    const cb = clipboard();
    expect(await copyEmail(email, { clipboard: cb })).toBe('text');
    expect(cb.writeText).toHaveBeenCalledWith('Hi');

    const rejecting = { ...clipboard(), write: vi.fn(async () => Promise.reject(new Error('no'))) };
    const env = {
      clipboard: rejecting,
      ClipboardItem: FakeClipboardItem as unknown as typeof ClipboardItem,
    };
    expect(await copyEmail(email, env)).toBe('text');
  });

  it('reports failure without a clipboard', async () => {
    expect(await copyEmail(email, {})).toBe('failed');
  });
});

describe('copyText', () => {
  it('returns false when the write is refused', async () => {
    const cb = {
      ...clipboard(),
      writeText: vi.fn(async () => Promise.reject(new Error('denied'))),
    };
    expect(await copyText('x', { clipboard: cb })).toBe(false);
  });
});

describe('share', () => {
  it('detects support', () => {
    expect(canShareText({})).toBe(false);
    expect(canShareText({ share: vi.fn() })).toBe(true);
    expect(canShareText({ share: vi.fn(), canShare: () => false })).toBe(false);
  });

  it('shares subject and text', async () => {
    const share = vi.fn(async (_data: ShareData) => {});
    expect(await shareEmail(email, { share })).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: email.subject, text: 'Hi' });
  });

  it('treats closing the share sheet as cancelled', async () => {
    const share = vi.fn(async () => Promise.reject(new DOMException('closed', 'AbortError')));
    expect(await shareEmail(email, { share })).toBe('cancelled');
  });
});

describe('mailtoUrl', () => {
  it('encodes subject and body', () => {
    expect(mailtoUrl({ subject: 'A & B', text: 'Line 1\nLine 2' })).toBe(
      'mailto:?subject=A%20%26%20B&body=Line%201%0ALine%202',
    );
  });
});
