/** Browser APIs for saving files, injectable for tests. */
export interface FileEnv {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  /** Touch-first device (phone/tablet): prefer the share sheet over a download. */
  touch: boolean;
  download(file: File): void;
}

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function browserFileEnv(): FileEnv {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  return {
    share: typeof nav?.share === 'function' ? nav.share.bind(nav) : undefined,
    canShare: typeof nav?.canShare === 'function' ? nav.canShare.bind(nav) : undefined,
    touch: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
    download,
  };
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Saves a file. On phones, opens the share sheet (save to Files/Drive, send by
 * email, AirDrop…), where downloads are awkward. Elsewhere, downloads it.
 */
export async function saveFile(file: File, env: FileEnv = browserFileEnv()): Promise<SaveResult> {
  const data: ShareData = { files: [file], title: file.name };
  if (env.touch && env.share && env.canShare?.(data)) {
    try {
      await env.share(data);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Share failed for another reason: fall back to a download.
    }
  }
  env.download(file);
  return 'downloaded';
}

export function dateStamp(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
