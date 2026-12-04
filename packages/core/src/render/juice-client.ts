import type juiceTypes from 'juice';
// @ts-expect-error -- `juice/client` (browser-safe build) ships no typings; same API as `juice`.
import juiceClient from 'juice/client';

/** `juice/client`, typed with the main package's typings. */
export const juice = juiceClient as typeof juiceTypes;
