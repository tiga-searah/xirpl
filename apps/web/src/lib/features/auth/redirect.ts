function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Sanitizes an auth callback redirect target to prevent open-redirect attacks.
 * Rejects ASCII control characters, allows relative paths (excluding
 * protocol-relative `//`, `/\`, and any path that resolves off-origin), and
 * allows same-origin absolute URLs; anything else falls back to `/`.
 */
export function safeTarget(
  to: string | null | undefined,
  origin?: string,
): string {
  if (!to || hasControlChars(to)) return '/';
  const trimmed = to.trim();
  if (!trimmed) return '/';

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return '/';
    }
    try {
      const base = origin ?? 'http://localhost';
      if (new URL(trimmed, base).origin !== new URL(base).origin) {
        return '/';
      }
      return trimmed;
    } catch {
      return '/';
    }
  }

  if (/^https?:\/\//i.test(trimmed) && origin) {
    try {
      const parsed = new URL(trimmed);
      const currentOrigin = new URL(origin).origin;
      if (parsed.origin === currentOrigin) {
        return parsed.href;
      }
    } catch {
      return '/';
    }
  }

  return '/';
}
