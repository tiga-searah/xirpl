import type HomeIcon from '@lucide/svelte/icons/home';

export type SidebarNavChild = {
  id: string;
  name: string;
  path: string;
  icon: typeof HomeIcon;
};

export type SidebarNavItem = {
  id: string;
  name: string;
  icon: typeof HomeIcon;
  path?: string;
  matchPrefix?: string;
  children?: readonly SidebarNavChild[];
};

export type SidebarNavGroup = {
  title: string;
  items: readonly SidebarNavItem[];
};
