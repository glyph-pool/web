import { describe, expect, it } from 'vitest';
import { isValidRigId, MAX_RIG_NAME_LENGTH, validateRigName } from './validation.js';

describe('rig form validation', () => {
  it('trims a valid rig name', () => {
    expect(validateRigName('  Basement 01  ')).toEqual({ ok: true, name: 'Basement 01' });
  });

  it('rejects empty, oversized, and control-character names', () => {
    expect(validateRigName('   ').ok).toBe(false);
    expect(validateRigName('x'.repeat(MAX_RIG_NAME_LENGTH + 1)).ok).toBe(false);
    expect(validateRigName('bad\u0000name').ok).toBe(false);
    expect(validateRigName(null).ok).toBe(false);
  });

  it('accepts only UUID-shaped rig ids rendered by the page', () => {
    expect(isValidRigId('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isValidRigId('not-a-rig')).toBe(false);
    expect(isValidRigId('11111111-1111-4111-8111-11111111111')).toBe(false);
    expect(isValidRigId(undefined)).toBe(false);
  });
});
