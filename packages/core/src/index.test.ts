import { describe, expect, it } from 'vitest';
import { FORMAT_VERSION } from './index';

describe('@mailsmith/core', () => {
  it('exposes the current format version', () => {
    expect(FORMAT_VERSION).toBe(1);
  });
});
