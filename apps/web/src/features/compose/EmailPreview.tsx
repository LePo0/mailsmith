import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shows the rendered (already sanitized) email in an isolated iframe.
 * `allow-same-origin` without `allow-scripts`: no script can run, and the
 * parent can still measure the content to size the frame.
 */
export function EmailPreview({ html, title }: { html: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(320);

  const measure = useCallback(() => {
    // The root element's height includes the body margins (body.scrollHeight does not).
    const root = frame.current?.contentDocument?.documentElement;
    if (root) setHeight(Math.max(160, Math.ceil(root.getBoundingClientRect().height) + 2));
  }, []);

  useEffect(() => {
    const body = frame.current?.contentDocument?.body;
    if (!body || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  });

  const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{margin:12px;}</style></head><body>${html}</body></html>`;

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups"
      onLoad={measure}
      style={{ height }}
      className="w-full rounded-md border bg-white"
    />
  );
}
