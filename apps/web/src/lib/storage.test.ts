import { requestPersistentStorage } from './storage';

describe('requestPersistentStorage', () => {
  it('asks for persistence when not yet persisted', async () => {
    const storage = { persisted: vi.fn(async () => false), persist: vi.fn(async () => true) };
    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).toHaveBeenCalledOnce();
  });

  it('does not ask again when already persisted', async () => {
    const storage = { persisted: vi.fn(async () => true), persist: vi.fn(async () => true) };
    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it('returns false when the API is missing or fails', async () => {
    expect(await requestPersistentStorage(undefined)).toBe(false);
    const failing = {
      persisted: vi.fn(async () => Promise.reject(new Error('x'))),
      persist: vi.fn(),
    };
    expect(await requestPersistentStorage(failing)).toBe(false);
  });
});
