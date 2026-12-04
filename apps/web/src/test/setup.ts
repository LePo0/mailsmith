import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import i18n from '@/i18n';

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
});
