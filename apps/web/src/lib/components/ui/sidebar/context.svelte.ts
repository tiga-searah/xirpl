import { getContext, setContext } from 'svelte';

export const SIDEBAR_COOKIE_NAME = 'sidebar_state';
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
export const SIDEBAR_WIDTH = '16rem';
export const SIDEBAR_WIDTH_MOBILE = '18rem';
export const SIDEBAR_WIDTH_ICON = '3rem';
export const SIDEBAR_KEYBOARD_SHORTCUT = 'b';

export type SidebarContextProps = {
  readonly state: 'expanded' | 'collapsed';
  readonly open: boolean;
  setOpen: (open: boolean | ((open: boolean) => boolean)) => void;
  readonly openMobile: boolean;
  setOpenMobile: (open: boolean | ((open: boolean) => boolean)) => void;
  readonly isMobile: boolean;
  toggleSidebar: () => void;
};

const SIDEBAR_CONTEXT_KEY = Symbol('xirpl:sidebar');

export function setSidebarContext(
  value: SidebarContextProps,
): SidebarContextProps {
  return setContext(SIDEBAR_CONTEXT_KEY, value);
}

export function useSidebar(): SidebarContextProps {
  const context = getContext<SidebarContextProps | undefined>(
    SIDEBAR_CONTEXT_KEY,
  );
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider.');
  }
  return context;
}
