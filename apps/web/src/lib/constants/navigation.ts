import AlbumIcon from '@lucide/svelte/icons/album';
import BookOpenCheckIcon from '@lucide/svelte/icons/book-open-check';
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
import HomeIcon from '@lucide/svelte/icons/home';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import WalletIcon from '@lucide/svelte/icons/wallet';
import type {
  SidebarNavChild,
  SidebarNavGroup,
  SidebarNavItem,
} from '#lib/types/navigation.ts';
import { canManageSchedules, canViewHabitRecap } from './habit-admin.ts';

export function getSidebarGroups(
  user?: { role?: string | null } | null,
): SidebarNavGroup[] {
  const role = user?.role;
  const showHabitRecap = canViewHabitRecap(role);
  const showScheduleManage = canManageSchedules(role);

  const habitChildren: SidebarNavChild[] = [
    {
      id: 'habit-journal',
      name: 'Kebiasaan',
      path: '/habit',
      icon: BookOpenCheckIcon,
    },
    {
      id: 'leaderboard',
      name: 'Leaderboard',
      path: '/leaderboard',
      icon: TrophyIcon,
    },
  ];

  const habitItem: SidebarNavItem = {
    id: 'journal',
    name: 'Jurnal',
    icon: BookOpenCheckIcon,
    matchPrefix: '/habit',
    children: habitChildren,
  };

  const scheduleChildren: SidebarNavChild[] = [
    {
      id: 'schedule-subject',
      name: 'Jadwal Pelajaran',
      path: '/schedules/subject',
      icon: CalendarDaysIcon,
    },
    {
      id: 'schedule-picket',
      name: 'Jadwal Piket',
      path: '/schedules/picket',
      icon: ClipboardListIcon,
    },
  ];

  const adminChildren: SidebarNavChild[] = [];

  if (showHabitRecap) {
    adminChildren.push({
      id: 'admin-habit-recap',
      name: 'Rekap Kebiasaan',
      path: '/habit/admin',
      icon: ScrollTextIcon,
    });
  }

  if (showScheduleManage) {
    adminChildren.push(
      {
        id: 'admin-schedule-subject',
        name: 'Kelola Pelajaran',
        path: '/schedules/subject?mode=manage',
        icon: SlidersHorizontalIcon,
      },
      {
        id: 'admin-schedule-picket',
        name: 'Kelola Piket',
        path: '/schedules/picket?mode=manage',
        icon: SlidersHorizontalIcon,
      },
    );
  }

  const menuItems: SidebarNavItem[] = [
    { id: 'home', name: 'Beranda', icon: HomeIcon, path: '/' },
    habitItem,
    {
      id: 'schedules',
      name: 'Jadwal',
      icon: CalendarDaysIcon,
      matchPrefix: '/schedules',
      children: scheduleChildren,
    },
    { id: 'funds', name: 'Kas Kelas', icon: WalletIcon, path: '/funds' },
    { id: 'albums', name: 'Album', icon: AlbumIcon, path: '/albums' },
  ];

  if (adminChildren.length > 0) {
    menuItems.push({
      id: 'admin',
      name: 'Admin',
      icon: ShieldCheckIcon,
      children: adminChildren,
    });
  }

  const groups: SidebarNavGroup[] = [
    {
      title: 'Menu',
      items: menuItems,
    },
  ];

  if (user) {
    groups.push({
      title: 'Event',
      items: [
        {
          id: 'bazzar-orders',
          name: 'Pesanan Bazzar',
          icon: ClipboardCheckIcon,
          path: '/bazzar-orders',
        },
      ],
    });
  }

  return groups;
}
