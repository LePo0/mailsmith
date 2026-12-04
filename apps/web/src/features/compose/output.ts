/** Browser APIs used for output, injectable for tests. */
export interface OutputEnv {
  clipboard?: Pick<Clipboard, 'write' | 'writeText'>;
  ClipboardItem?: typeof ClipboardItem;
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  /** Copies rendered HTML the way a user selection would (see `copyBySelection`). */
  selectionCopy?: (html: string) => boolean;
  /** Try `selectionCopy` first (phones and tablets). */
  preferSelection?: boolean;
}

/**
 * Renders the HTML off-screen, selects it and runs the browser's own copy, like
 * a user selecting the email on a web page. Mobile browsers then put richer
 * formats on the clipboard (e.g. a web archive on iOS) than with
 * `clipboard.write`, and mobile email apps paste those with formatting more often.
 * Must run synchronously inside the click handler.
 */
export function copyBySelection(html: string): boolean {
  // An iframe keeps the app's CSS out: browsers serialize computed styles into
  // the copied HTML, and the app's reset (e.g. no list bullets) would leak in.
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  Object.assign(frame.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '600px',
    height: '400px',
    opacity: '0',
    pointerEvents: 'none',
    border: '0',
    zIndex: '-1',
  });
  document.body.append(frame);
  try {
    const doc = frame.contentDocument;
    const selection = frame.contentWindow?.getSelection();
    if (!doc || !selection) return false;
    // `html` is the rendered email, already sanitized by the render pipeline.
    doc.body.innerHTML = html;
    const range = doc.createRange();
    range.selectNodeContents(doc.body);
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      return doc.execCommand('copy');
    } catch {
      return false;
    } finally {
      selection.removeAllRanges();
    }
  } finally {
    frame.remove();
  }
}

export function browserOutputEnv(): OutputEnv {
  if (typeof navigator === 'undefined') return {};
  return {
    clipboard: navigator.clipboard,
    ClipboardItem: typeof ClipboardItem === 'undefined' ? undefined : ClipboardItem,
    share: typeof navigator.share === 'function' ? navigator.share.bind(navigator) : undefined,
    canShare:
      typeof navigator.canShare === 'function' ? navigator.canShare.bind(navigator) : undefined,
    selectionCopy: typeof document === 'undefined' ? undefined : copyBySelection,
    preferSelection: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
  };
}

export type CopyResult = 'rich' | 'text' | 'failed';

/**
 * Copies the email with both `text/html` and `text/plain`, so rich editors
 * (Outlook, Gmail) paste the formatted version. On touch devices, a selection
 * copy is tried first (see `copyBySelection`). Falls back to plain text when
 * rich copies are not supported.
 */
export async function copyEmail(
  email: { html: string; text: string },
  env: OutputEnv = browserOutputEnv(),
): Promise<CopyResult> {
  // Before any `await`: the selection copy needs the click's user activation.
  if (env.preferSelection && env.selectionCopy?.(email.html)) return 'rich';
  const { clipboard, ClipboardItem: Item } = env;
  if (clipboard && Item) {
    try {
      await clipboard.write([
        new Item({
          'text/html': new Blob([email.html], { type: 'text/html' }),
          'text/plain': new Blob([email.text], { type: 'text/plain' }),
        }),
      ]);
      return 'rich';
    } catch {
      // Some browsers reject rich writes: try plain text below.
    }
  }
  return (await copyText(email.text, env)) ? 'text' : 'failed';
}

export async function copyText(
  text: string,
  env: OutputEnv = browserOutputEnv(),
): Promise<boolean> {
  if (!env.clipboard) return false;
  try {
    await env.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function canShareText(env: OutputEnv = browserOutputEnv()): boolean {
  if (!env.share) return false;
  return env.canShare ? env.canShare({ title: 'x', text: 'x' }) : true;
}

export type ShareResult = 'shared' | 'cancelled' | 'failed';

/** Opens the system share sheet with the subject and plain-text body. */
export async function shareEmail(
  email: { subject: string; text: string },
  env: OutputEnv = browserOutputEnv(),
): Promise<ShareResult> {
  if (!env.share) return 'failed';
  try {
    await env.share({ title: email.subject, text: email.text });
    return 'shared';
  } catch (error) {
    // The user closing the share sheet is not an error.
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

/**
 * `mailto:` link with subject and plain-text body. Some mail apps truncate
 * very long links (around 2000 characters).
 */
export function mailtoUrl(email: { subject: string; text: string }): string {
  const params = [
    `subject=${encodeURIComponent(email.subject)}`,
    `body=${encodeURIComponent(email.text)}`,
  ];
  return `mailto:?${params.join('&')}`;
}
