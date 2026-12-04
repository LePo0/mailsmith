/**
 * Asks the browser not to evict IndexedDB under storage pressure. Without it,
 * iOS Safari may wipe data after 7 days without use (unless the app is installed).
 * Returns whether storage is persistent.
 */
export async function requestPersistentStorage(
  storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined = typeof navigator !==
  'undefined'
    ? navigator.storage
    : undefined,
): Promise<boolean> {
  if (!storage?.persist) return false;
  try {
    if (await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
