/**
 * Sanitizes an auth callback redirect target to prevent open-redirect attacks.
 * Allows relative paths (excluding protocol-relative `//` and `/\`) and
 * same-origin absolute URLs; anything else falls back to `/`.
 */
export function safeTarget(
  to: string | null | undefined,
  origin?: string,
): string {
  if (!to) return '/';
  const trimmed = to.trim();
  if (!trimmed) return '/';

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return '/';
    }
    return trimmed;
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
