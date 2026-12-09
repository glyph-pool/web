export const MAX_RIG_NAME_LENGTH = 64;

const RIG_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export type RigNameResult = { ok: true; name: string } | { ok: false; error: string };

/**
 * Mirror the pool's name rule for immediate feedback. The pool remains the
 * authority; this never widens what it accepts.
 */
export function validateRigName(input: unknown): RigNameResult {
  if (typeof input !== 'string') {
    return { ok: false, error: 'Enter a rig name.' };
  }
  const name = input.trim();
  if (name.length === 0) {
    return { ok: false, error: 'Enter a rig name.' };
  }
  if (name.length > MAX_RIG_NAME_LENGTH) {
    return { ok: false, error: `Rig names can be at most ${MAX_RIG_NAME_LENGTH} characters.` };
  }
  if (hasControlCharacters(name)) {
    return { ok: false, error: 'Rig names cannot contain control characters.' };
  }
  return { ok: true, name };
}

/** Browser forms only ever submit ids the page rendered; reject anything else. */
export function isValidRigId(value: unknown): value is string {
  return typeof value === 'string' && RIG_ID_PATTERN.test(value);
}
