import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import '@/i18n';
import { App } from '@/app/App';
import { createDatabase, needsSeed, type MailsmithDb } from '@/db';
import { listenForInstallPrompt } from '@/lib/install';
import { requestPersistentStorage } from '@/lib/storage';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

listenForInstallPrompt();
const db = createDatabase();
void requestPersistentStorage();

async function seed(database: MailsmithDb) {
  if (!(await needsSeed(database))) return;
  const { seedDatabase } = await import('@/db/seed');
  await seedDatabase(database);
}

// Seed before the first render so the library never flashes an empty state.
void seed(db)
  .catch((error: unknown) => console.error('Seeding the database failed', error))
  .finally(() => {
    createRoot(container).render(
      <StrictMode>
        <App db={db} />
      </StrictMode>,
    );
  });
