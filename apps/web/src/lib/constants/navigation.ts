import IconAlbum from '@tabler/icons-svelte-runes/icons/album';
import IconAlbumFilled from '@tabler/icons-svelte-runes/icons/album-filled';
import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
import IconBook2Filled from '@tabler/icons-svelte-runes/icons/book-2-filled';
import IconCalendarEvent from '@tabler/icons-svelte-runes/icons/calendar-event';
import IconCalendarEventFilled from '@tabler/icons-svelte-runes/icons/calendar-event-filled';
import IconClipboardCheck from '@tabler/icons-svelte-runes/icons/clipboard-check';
import IconClipboardCheckFilled from '@tabler/icons-svelte-runes/icons/clipboard-check-filled';
import IconClipboardList from '@tabler/icons-svelte-runes/icons/clipboard-list';
import IconClipboardListFilled from '@tabler/icons-svelte-runes/icons/clipboard-list-filled';
import IconCreditCard from '@tabler/icons-svelte-runes/icons/credit-card';
import IconCreditCardFilled from '@tabler/icons-svelte-runes/icons/credit-card-filled';
import IconHome from '@tabler/icons-svelte-runes/icons/home';
import IconHomeFilled from '@tabler/icons-svelte-runes/icons/home-filled';
import IconFileText from '@tabler/icons-svelte-runes/icons/file-text';
import IconFileTextFilled from '@tabler/icons-svelte-runes/icons/file-text-filled';
import IconShieldCheck from '@tabler/icons-svelte-runes/icons/shield-check';
import IconShieldCheckFilled from '@tabler/icons-svelte-runes/icons/shield-check-filled';
import IconAdjustmentsHorizontal from '@tabler/icons-svelte-runes/icons/adjustments-horizontal';
import IconAdjustmentsHorizontalFilled from '@tabler/icons-svelte-runes/icons/adjustments-horizontal-filled';
import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
import IconTrophyFilled from '@tabler/icons-svelte-runes/icons/trophy-filled';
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
      icon: IconBook2,
      iconFilled: IconBook2Filled,
    },
    {
      id: 'leaderboard',
      name: 'Leaderboard',
      path: '/leaderboard',
      icon: IconTrophy,
      iconFilled: IconTrophyFilled,
    },
  ];

  const habitItem: SidebarNavItem = {
    id: 'journal',
    name: 'Jurnal',
    icon: IconBook2,
    iconFilled: IconBook2Filled,
    matchPrefix: '/habit',
    children: habitChildren,
  };

  const scheduleChildren: SidebarNavChild[] = [
    {
      id: 'schedule-subject',
      name: 'Jadwal Pelajaran',
      path: '/schedules/subject',
      icon: IconCalendarEvent,
      iconFilled: IconCalendarEventFilled,
    },
    {
      id: 'schedule-picket',
      name: 'Jadwal Piket',
      path: '/schedules/picket',
      icon: IconClipboardList,
      iconFilled: IconClipboardListFilled,
    },
  ];

  const adminChildren: SidebarNavChild[] = [];

  if (showHabitRecap) {
    adminChildren.push({
      id: 'admin-habit-recap',
      name: 'Rekap Kebiasaan',
      path: '/habit/admin',
      icon: IconFileText,
      iconFilled: IconFileTextFilled,
    });
  }

  if (showScheduleManage) {
    adminChildren.push(
      {
        id: 'admin-schedule-subject',
        name: 'Kelola Pelajaran',
        path: '/schedules/subject?mode=manage',
        icon: IconAdjustmentsHorizontal,
        iconFilled: IconAdjustmentsHorizontalFilled,
      },
      {
        id: 'admin-schedule-picket',
        name: 'Kelola Piket',
        path: '/schedules/picket?mode=manage',
        icon: IconAdjustmentsHorizontal,
        iconFilled: IconAdjustmentsHorizontalFilled,
      },
    );
  }

  const menuItems: SidebarNavItem[] = [
    {
      id: 'home',
      name: 'Beranda',
      icon: IconHome,
      iconFilled: IconHomeFilled,
      path: '/',
    },
    habitItem,
    {
      id: 'schedules',
      name: 'Jadwal',
      icon: IconCalendarEvent,
      iconFilled: IconCalendarEventFilled,
      matchPrefix: '/schedules',
      children: scheduleChildren,
    },
    {
      id: 'funds',
      name: 'Kas Kelas',
      icon: IconCreditCard,
      iconFilled: IconCreditCardFilled,
      path: '/funds',
    },
    {
      id: 'albums',
      name: 'Album',
      icon: IconAlbum,
      iconFilled: IconAlbumFilled,
      path: '/albums',
    },
  ];

  if (adminChildren.length > 0) {
    menuItems.push({
      id: 'admin',
      name: 'Admin',
      icon: IconShieldCheck,
      iconFilled: IconShieldCheckFilled,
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
          icon: IconClipboardCheck,
          iconFilled: IconClipboardCheckFilled,
          path: '/bazzar-orders',
        },
      ],
    });
  }

  return groups;
}
