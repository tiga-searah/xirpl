import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { resolveSession } from '#lib/server/auth/session.ts';
import { applySecurityHeaders } from '#lib/server/security/headers.ts';

const ADMIN_LEGACY_HOST = 'admin-xirpl.tigasearah.my.id';
const ADMIN_REDIRECT_URL = 'https://xirpl.tigasearah.my.id/admin';

function getRequestHostname(event: Parameters<Handle>[0]['event']): string {
  const hostHeader =
    event.request.headers.get('x-forwarded-host') ??
    event.request.headers.get('host');
  const rawHost = hostHeader?.split(',')[0]?.trim();
  const hostname = rawHost ? rawHost.split(':')[0] : event.url.hostname;
  return hostname.toLowerCase();
}

export const handle: Handle = async ({ event, resolve }) => {
  if (getRequestHostname(event) === ADMIN_LEGACY_HOST) {
    return Response.redirect(ADMIN_REDIRECT_URL, 302);
  }

  const start = performance.now();

  const session = await resolveSession(event.request.headers.get('cookie'), {
    fetchFn: event.fetch,
  });

  event.locals.user = session.user;
  event.locals.isAdmin = session.isAdmin;

  const response = await resolve(event);

  for (const cookie of session.setCookies) {
    response.headers.append('set-cookie', cookie);
  }

  applySecurityHeaders(response);

  if (!import.meta.env?.VITEST && process.env.NODE_ENV !== 'test') {
    const durationMs = Math.round(performance.now() - start);
    console.info(
      `[web] ${event.request.method} ${event.url.pathname} ${response.status} ${durationMs}ms`,
    );
  }

  return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
  if (kind === 'framework' && error.status === 404) {
    return { message: error.message };
  }

  console.error('[server error]', {
    kind,
    path: event.url.pathname,
    error,
  });

  return {
    message: 'Terjadi kesalahan pada server. Silakan coba lagi.',
  };
};
