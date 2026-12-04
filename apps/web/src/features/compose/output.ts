/** Browser APIs used for output, injectable for tests. */
export interface OutputEnv {
  clipboard?: Pick<Clipboard, 'write' | 'writeText'>;
  ClipboardItem?: typeof ClipboardItem;
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
}

export function browserOutputEnv(): OutputEnv {
  if (typeof navigator === 'undefined') return {};
  return {
    clipboard: navigator.clipboard,
    ClipboardItem: typeof ClipboardItem === 'undefined' ? undefined : ClipboardItem,
    share: typeof navigator.share === 'function' ? navigator.share.bind(navigator) : undefined,
    canShare:
      typeof navigator.canShare === 'function' ? navigator.canShare.bind(navigator) : undefined,
  };
}

export type CopyResult = 'rich' | 'text' | 'failed';

/**
 * Copies the email with both `text/html` and `text/plain`, so rich editors
 * (Outlook, Gmail) paste the formatted version. Falls back to plain text when
 * rich clipboard writes are not supported.
 */
export async function copyEmail(
  email: { html: string; text: string },
  env: OutputEnv = browserOutputEnv(),
): Promise<CopyResult> {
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
