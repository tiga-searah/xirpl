import { redirect } from '@sveltejs/kit';
import { SIDEBAR_COOKIE_NAME } from '#lib/components/ui/sidebar/context.svelte.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, locals, url }) => {
  if (!locals.user) {
    redirect(302, `/login?r=${encodeURIComponent(url.pathname + url.search)}`);
  }

  const defaultOpen = cookies.get(SIDEBAR_COOKIE_NAME) === 'true';

  if (!locals.isAdmin) {
    return {
      forbidden: true as const,
      user: locals.user,
      defaultOpen,
    };
  }

  return {
    forbidden: false as const,
    user: locals.user,
    defaultOpen,
  };
};
