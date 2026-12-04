import { TEMPLATE_FORMAT_VERSION } from '@mailsmith/core';

// Placeholder shell. UI strings move to react-i18next in Step 3.
export function App() {
  return (
    <main>
      <h1>mailsmith</h1>
      <p>Format v{TEMPLATE_FORMAT_VERSION}</p>
    </main>
  );
}
