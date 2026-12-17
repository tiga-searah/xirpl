import AlbumIcon from '@lucide/svelte/icons/album';
import BookOpenCheckIcon from '@lucide/svelte/icons/book-open-check';
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
import HomeIcon from '@lucide/svelte/icons/home';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import UserCogIcon from '@lucide/svelte/icons/user-cog';
import UsersIcon from '@lucide/svelte/icons/users';

export type SidebarNavItem = {
  name: string;
  icon: typeof HomeIcon;
  path?: string;
};

export type SidebarNavGroup = {
  title: string;
  items: readonly SidebarNavItem[];
};

export const APP_SIDEBAR_GROUPS: readonly SidebarNavGroup[] = [
  {
    title: 'Menu',
    items: [
      { name: 'Home', icon: HomeIcon, path: '/' },
      { name: 'Album', icon: AlbumIcon, path: '/albums' },
      { name: 'Jurnal Kebiasaan', icon: BookOpenCheckIcon, path: '/habit' },
      { name: 'Peringkat', icon: TrophyIcon, path: '/leaderboard' },
      {
        name: 'Jadwal Pelajaran',
        icon: CalendarDaysIcon,
        path: '/schedules/subject',
      },
      {
        name: 'Jadwal Piket',
        icon: ClipboardListIcon,
        path: '/schedules/picket',
      },
    ],
  },
] as const;

export const ADMIN_SIDEBAR_GROUPS: readonly SidebarNavGroup[] = [
  {
    title: 'Menu',
    items: [
      { name: 'Beranda', icon: HomeIcon, path: '/admin' },
      { name: 'Kebiasaan', icon: ScrollTextIcon, path: '/admin/habit' },
      {
        name: 'Jadwal Pelajaran',
        icon: CalendarDaysIcon,
        path: '/admin/schedules',
      },
      { name: 'Jadwal Piket', icon: ClipboardListIcon, path: '/admin/picket' },
      { name: 'Pengubah Role', icon: UserCogIcon },
    ],
  },
] as const;

export const ADMIN_DASHBOARD_SECTIONS = [
  {
    href: '/admin/habit',
    title: 'Dashboard Kebiasaan',
    desc: 'Rekap kebiasaan seluruh anggota kelas.',
    icon: ScrollTextIcon,
    ready: true,
    accent: 'bg-pastel-blue',
  },
  {
    href: '/admin/schedules',
    title: 'Jadwal Pelajaran',
    desc: 'Kelola jadwal pelajaran kelas.',
    icon: CalendarDaysIcon,
    ready: true,
    accent: 'bg-pastel-green',
  },
  {
    href: '/admin/picket',
    title: 'Jadwal Piket',
    desc: 'Kelola jadwal piket harian kelas.',
    icon: UsersIcon,
    ready: true,
    accent: 'bg-pastel-yellow',
  },
] as const;

export type AdminDashboardSection = (typeof ADMIN_DASHBOARD_SECTIONS)[number];
