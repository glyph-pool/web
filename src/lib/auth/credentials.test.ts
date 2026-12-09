import { describe, expect, it } from 'vitest';
import {
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  normalizeUsername,
  safeRedirectPath,
  syntheticEmail,
  validatePassword,
  validateUsername,
} from './credentials';

describe('syntheticEmail', () => {
  it('derives the canonical non-routable address from a username', () => {
    expect(syntheticEmail('miner_one')).toBe('miner_one@id.glyph-pool.invalid');
  });

  it('normalizes case and surrounding whitespace before deriving the address', () => {
    expect(syntheticEmail('  MinerOne  ')).toBe('minerone@id.glyph-pool.invalid');
  });
});

describe('normalizeUsername', () => {
  it('trims and lowercases', () => {
    expect(normalizeUsername('  GlyphMiner ')).toBe('glyphminer');
  });
});

describe('validateUsername', () => {
  it('accepts letters, numbers, and underscores within the length bounds', () => {
    expect(validateUsername('miner_01')).toBeNull();
    expect(validateUsername('a'.repeat(MIN_USERNAME_LENGTH))).toBeNull();
    expect(validateUsername('a'.repeat(MAX_USERNAME_LENGTH))).toBeNull();
  });

  it('rejects empty, short, long, and non-alphanumeric usernames', () => {
    expect(validateUsername('   ')).not.toBeNull();
    expect(validateUsername('a'.repeat(MIN_USERNAME_LENGTH - 1))).not.toBeNull();
    expect(validateUsername('a'.repeat(MAX_USERNAME_LENGTH + 1))).not.toBeNull();
    expect(validateUsername('miner one')).not.toBeNull();
    expect(validateUsername('miner@one')).not.toBeNull();
    expect(validateUsername('miner-one')).not.toBeNull();
  });
});

describe('validatePassword', () => {
  it('enforces the length bounds', () => {
    expect(validatePassword('short')).not.toBeNull();
    expect(validatePassword('elevenchars')).not.toBeNull();
    expect(validatePassword('twelve-chars')).toBeNull();
  });
});

describe('safeRedirectPath', () => {
  it('keeps relative paths and rejects absolute or protocol-relative URLs', () => {
    expect(safeRedirectPath('/dashboard')).toBe('/dashboard');
    expect(safeRedirectPath('/login?redirectTo=%2Fdashboard')).toBe(
      '/login?redirectTo=%2Fdashboard',
    );
    expect(safeRedirectPath('https://evil.example')).toBe('/dashboard');
    expect(safeRedirectPath('//evil.example')).toBe('/dashboard');
    expect(safeRedirectPath('/\\evil.example')).toBe('/dashboard');
    expect(safeRedirectPath(null)).toBe('/dashboard');
  });
});
