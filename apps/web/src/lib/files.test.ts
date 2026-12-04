import { dateStamp, saveFile, type FileEnv } from './files';

const file = new File(['x'], 'a.md', { type: 'text/markdown' });

function env(overrides: Partial<FileEnv> = {}): FileEnv {
  return { touch: false, download: vi.fn(), ...overrides };
}

describe('saveFile', () => {
  it('downloads on desktop, even when sharing files is possible', async () => {
    const e = env({ share: vi.fn(), canShare: () => true });
    expect(await saveFile(file, e)).toBe('downloaded');
    expect(e.download).toHaveBeenCalledWith(file);
    expect(e.share).not.toHaveBeenCalled();
  });

  it('uses the share sheet on touch devices', async () => {
    const share = vi.fn(async (_data: ShareData) => {});
    const e = env({ touch: true, share, canShare: () => true });
    expect(await saveFile(file, e)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [file], title: 'a.md' });
    expect(e.download).not.toHaveBeenCalled();
  });

  it('downloads on touch devices that cannot share files', async () => {
    const e = env({ touch: true, share: vi.fn(), canShare: () => false });
    expect(await saveFile(file, e)).toBe('downloaded');
  });

  it('reports a closed share sheet as cancelled, and falls back on other errors', async () => {
    const abort = env({
      touch: true,
      canShare: () => true,
      share: vi.fn(async () => Promise.reject(new DOMException('x', 'AbortError'))),
    });
    expect(await saveFile(file, abort)).toBe('cancelled');
    const broken = env({
      touch: true,
      canShare: () => true,
      share: vi.fn(async () => Promise.reject(new Error('x'))),
    });
    expect(await saveFile(file, broken)).toBe('downloaded');
  });
});

describe('dateStamp', () => {
  it('formats as YYYY-MM-DD', () => {
    expect(dateStamp(new Date('2026-12-04T10:00:00Z'))).toBe('2026-12-04');
  });
});
