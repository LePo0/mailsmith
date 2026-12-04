import { juice } from './juice-client';

/**
 * Inlines `<style>` rules into `style` attributes (most email clients ignore
 * `<style>` once pasted) and removes the `<style>` blocks.
 */
export function inlineCss(html: string): string {
  return juice(html, {
    removeStyleTags: true,
    preserveMediaQueries: false,
    preserveFontFaces: false,
    preserveKeyFrames: false,
    preservePseudos: false,
    applyWidthAttributes: true,
    applyAttributesTableElements: true,
  });
}
