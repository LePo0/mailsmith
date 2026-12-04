import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import '@/i18n';
import { App } from '@/app/App';
import { createDatabase, seedDatabase } from '@/db';
import { requestPersistentStorage } from '@/lib/storage';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

const db = createDatabase();
void requestPersistentStorage();

// Seed before the first render so the library never flashes an empty state.
void seedDatabase(db)
  .catch((error: unknown) => console.error('Seeding the database failed', error))
  .finally(() => {
    createRoot(container).render(
      <StrictMode>
        <App db={db} />
      </StrictMode>,
    );
  });
