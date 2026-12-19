import type IconHome from '@tabler/icons-svelte-runes/icons/home';

export type SidebarNavChild = {
  id: string;
  name: string;
  path: string;
  icon: typeof IconHome;
  iconFilled?: typeof IconHome;
};

export type SidebarNavItem = {
  id: string;
  name: string;
  icon: typeof IconHome;
  iconFilled?: typeof IconHome;
  path?: string;
  matchPrefix?: string;
  children?: readonly SidebarNavChild[];
};

export type SidebarNavGroup = {
  title: string;
  items: readonly SidebarNavItem[];
};
