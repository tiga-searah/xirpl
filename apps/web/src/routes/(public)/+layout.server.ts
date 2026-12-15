import { SIDEBAR_COOKIE_NAME } from '#lib/components/ui/sidebar/context.svelte.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, locals }) => {
  const defaultOpen = cookies.get(SIDEBAR_COOKIE_NAME) === 'true';
  return {
    defaultOpen,
    user: locals.user,
    isAdmin: locals.isAdmin,
  };
};
