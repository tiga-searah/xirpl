import AlbumIcon from '@lucide/svelte/icons/album';
import BookOpenCheckIcon from '@lucide/svelte/icons/book-open-check';
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
import HomeIcon from '@lucide/svelte/icons/home';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import WalletIcon from '@lucide/svelte/icons/wallet';
import {
  canManageSchedules,
  canViewHabitRecap,
} from './habit-admin.ts';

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
  ];

  if (showHabitRecap) {
    habitChildren.push({
      id: 'habit-recap',
      name: 'Rekap Kelas',
      path: '/habit?tab=rekap',
      icon: ScrollTextIcon,
    });
  }

  habitChildren.push({
    id: 'leaderboard',
    name: 'Leaderboard',
    path: '/leaderboard',
    icon: TrophyIcon,
  });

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

  if (showScheduleManage) {
    scheduleChildren.push(
      {
        id: 'schedule-subject-manage',
        name: 'Kelola Pelajaran',
        path: '/schedules/subject?mode=manage',
        icon: SlidersHorizontalIcon,
      },
      {
        id: 'schedule-picket-manage',
        name: 'Kelola Piket',
        path: '/schedules/picket?mode=manage',
        icon: SlidersHorizontalIcon,
      },
    );
  }

  const groups: SidebarNavGroup[] = [
    {
      title: 'Menu',
      items: [
        { id: 'home', name: 'Beranda', icon: HomeIcon, path: '/' },
        habitItem,
        {
          id: 'schedules',
          name: 'Jadwal',
          icon: CalendarDaysIcon,
          matchPrefix: '/schedules',
          children: scheduleChildren,
        },
        { id: 'kas', name: 'Kas Kelas', icon: WalletIcon, path: '/kas' },
        { id: 'albums', name: 'Album', icon: AlbumIcon, path: '/albums' },
      ],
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
