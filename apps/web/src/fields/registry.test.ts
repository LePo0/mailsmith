import { fieldTypes } from '@mailsmith/core';
import { fieldEditors } from './registry';

describe('field editor registry', () => {
  it('has an editor for every core field type', () => {
    expect(Object.keys(fieldEditors).sort()).toEqual(Object.keys(fieldTypes).sort());
  });
});
