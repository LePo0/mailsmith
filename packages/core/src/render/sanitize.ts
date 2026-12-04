import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';

const CONFIG: Config = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'option'],
  ALLOW_DATA_ATTR: false,
};

let purifier: DOMPurify | undefined;

/**
 * Removes scripts, event handlers and other unsafe markup. Needs a DOM
 * (browser, or jsdom in tests): throws rather than returning unsanitized HTML.
 */
export function sanitize(html: string): string {
  if (!purifier) {
    const window = (globalThis as { window?: Parameters<typeof createDOMPurify>[0] }).window;
    if (!window) throw new Error('sanitize() requires a DOM window (browser or jsdom)');
    purifier = createDOMPurify(window);
  }
  if (!purifier.isSupported) throw new Error('DOMPurify is not supported in this environment');
  return purifier.sanitize(html, { ...CONFIG, RETURN_TRUSTED_TYPE: false });
}
