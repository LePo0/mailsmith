import { createDatabase, type MailsmithDb } from '@/db';

let counter = 0;

/** A fresh, empty IndexedDB database (fake-indexeddb) per test. */
export function createTestDatabase(): MailsmithDb {
  counter += 1;
  return createDatabase(`mailsmith-test-${counter}-${Date.now()}`);
}
