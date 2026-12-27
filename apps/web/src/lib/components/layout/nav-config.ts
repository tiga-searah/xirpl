import IconBell from '@tabler/icons-svelte-runes/icons/bell';
import IconBellFilled from '@tabler/icons-svelte-runes/icons/bell-filled';
import IconBolt from '@tabler/icons-svelte-runes/icons/bolt';
import IconBoltFilled from '@tabler/icons-svelte-runes/icons/bolt-filled';
import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
import IconBook2Filled from '@tabler/icons-svelte-runes/icons/book-2-filled';
import IconCalendarOff from '@tabler/icons-svelte-runes/icons/calendar-off';
import IconChartPie from '@tabler/icons-svelte-runes/icons/chart-pie';
import IconChartPieFilled from '@tabler/icons-svelte-runes/icons/chart-pie-filled';
import IconClipboardCheck from '@tabler/icons-svelte-runes/icons/clipboard-check';
import IconClipboardCheckFilled from '@tabler/icons-svelte-runes/icons/clipboard-check-filled';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconClockFilled from '@tabler/icons-svelte-runes/icons/clock-filled';
import IconCoin from '@tabler/icons-svelte-runes/icons/coin';
import IconCoinFilled from '@tabler/icons-svelte-runes/icons/coin-filled';
import IconHome from '@tabler/icons-svelte-runes/icons/home';
import IconHomeFilled from '@tabler/icons-svelte-runes/icons/home-filled';
import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
import IconPhotoFilled from '@tabler/icons-svelte-runes/icons/photo-filled';
import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
import IconShieldLockFilled from '@tabler/icons-svelte-runes/icons/shield-lock-filled';
import IconTarget from '@tabler/icons-svelte-runes/icons/target';
import IconTargetFilled from '@tabler/icons-svelte-runes/icons/target-filled';
import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
import IconTrophyFilled from '@tabler/icons-svelte-runes/icons/trophy-filled';
import IconUser from '@tabler/icons-svelte-runes/icons/user';
import IconUsers from '@tabler/icons-svelte-runes/icons/users';
import type { Component } from 'svelte';
import EventIcon from '#lib/components/shared/EventIcon.svelte';
import EventIconFilled from '#lib/components/shared/EventIconFilled.svelte';
import HabitIcon from '#lib/components/shared/HabitIcon.svelte';
import HabitIconFilled from '#lib/components/shared/HabitIconFilled.svelte';
import RamadanIcon from '#lib/components/shared/RamadanIcon.svelte';
import RamadanIconFilled from '#lib/components/shared/RamadanIconFilled.svelte';
import { canAny } from '#lib/utils/permissions.js';

export const NAV_GROUPS: readonly NavGroup[] = [
	{
		id: 'main',
		items: [
			{
				label: 'Beranda',
				href: '/',
				icon: IconHome,
				iconFilled: IconHomeFilled,
				matchExact: true,
			},
			{
				label: 'Jurnal',
				href: '/journals/habit',
				icon: IconBook2,
				iconFilled: IconBook2Filled,
				scopes: ['journals.submit'],
				matchExact: true,
				children: [
					{
						label: 'Kebiasaan',
						href: '/journals/habit',
						icon: HabitIcon,
						iconFilled: HabitIconFilled,
						matchExact: true,
					},
					{
						label: 'Ramadhan',
						href: '/journals/ramadan',
						icon: RamadanIcon,
						iconFilled: RamadanIconFilled,
						locked: true,
					},
				],
			},
			{
				label: 'Tugas',
				href: '/assignments',
				icon: IconClipboardCheck,
				iconFilled: IconClipboardCheckFilled,
				scopes: ['assignments.view'],
			},
			{
				label: 'Jadwal',
				href: '/schedules',
				icon: IconClock,
				iconFilled: IconClockFilled,
			},
		],
	},
	{
		id: 'class',
		label: 'Kelas',
		items: [
			{
				label: 'Pengumuman',
				href: '/announcements',
				icon: IconBell,
				iconFilled: IconBellFilled,
				scopes: ['announcements.view'],
			},
			{
				label: 'Kas',
				href: '/treasury',
				icon: IconCoin,
				iconFilled: IconCoinFilled,
				scopes: ['treasury.view'],
			},
			{
				label: 'Aktivitas',
				href: '/activities',
				icon: IconBolt,
				iconFilled: IconBoltFilled,
				scopes: ['activities.view'],
			},
			{
				label: 'Album',
				href: '/albums',
				icon: IconPhoto,
				iconFilled: IconPhotoFilled,
			},
			{
				label: 'Anggota',
				href: '/members',
				icon: IconUsers,
				scopes: ['users.view'],
			},
		],
	},
	{
		id: 'progress',
		label: 'Progres',
		items: [
			{
				label: 'Peringkat',
				href: '/leaderboards',
				icon: IconTrophy,
				iconFilled: IconTrophyFilled,
				scopes: ['leaderboards.view'],
			},
			{
				label: 'Misi',
				href: '/quests',
				icon: IconTarget,
				iconFilled: IconTargetFilled,
				scopes: ['gamification.view'],
			},
			{
				label: 'Event',
				href: '/events',
				icon: EventIcon,
				iconFilled: EventIconFilled,
				scopes: ['events.view'],
			},
		],
	},
	{
		id: 'manage',
		label: 'Kelola',
		items: [
			{
				label: 'Rekap Kelas',
				href: '/journals/habit/summary',
				icon: IconChartPie,
				iconFilled: IconChartPieFilled,
				scopes: ['journals.class.summary'],
			},
			{
				label: 'Hari Libur',
				href: '/settings/holidays',
				icon: IconCalendarOff,
				scopes: ['holidays.view'],
			},
			{
				label: 'Izin',
				href: '/settings/permissions',
				icon: IconShieldLock,
				iconFilled: IconShieldLockFilled,
				scopes: ['users.permissions.update'],
			},
		],
	},
];

export const MOBILE_PRIMARY_NAV: readonly NavItem[] = [
	{
		label: 'Beranda',
		href: '/',
		icon: IconHome,
		iconFilled: IconHomeFilled,
		matchExact: true,
	},
	{
		label: 'Tugas',
		href: '/assignments',
		icon: IconClipboardCheck,
		iconFilled: IconClipboardCheckFilled,
		scopes: ['assignments.view'],
	},
	{
		label: 'Jurnal',
		href: '/journals/habit',
		icon: IconBook2,
		iconFilled: IconBook2Filled,
		scopes: ['journals.submit'],
		matchExact: true,
	},
	{
		label: 'Jadwal',
		href: '/schedules',
		icon: IconClock,
		iconFilled: IconClockFilled,
	},
];

const MOBILE_PRIMARY_HREFS = new Set(
	MOBILE_PRIMARY_NAV.map((item) => item.href),
);

export const QUICK_LINKS: readonly NavItem[] = [
	{ label: 'Profil', href: '/profile', icon: IconUser },
	{ label: 'Pengaturan', href: '/settings', icon: IconSettings },
];

/**
 * Filters mobile primary bottom-nav items for the active user's role/permissions.
 * @param role Active user's role string.
 * @param effectivePermissions Precomputed effective permission scopes.
 * @returns Accessible primary bottom-nav items in display order.
 */
export function getVisibleMobilePrimaryNav(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
) {
	return MOBILE_PRIMARY_NAV.filter(
		(item) => !item.scopes || canAny(role, effectivePermissions, item.scopes),
	);
}

/**
 * Filters navigation groups to items shown in the mobile "Lainnya" bottom sheet:
 * all visible items not already in `MOBILE_PRIMARY_NAV`, plus locked sub-items
 * (such as Ramadhan) so they remain visible with their locked state.
 * @param role Active user's role string.
 * @param effectivePermissions Precomputed effective permission scopes.
 * @returns Remaining navigation groups for the "Lainnya" sheet.
 */
export function getMobileMoreGroups(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
) {
	const visibleGroups = getVisibleNavGroups(role, effectivePermissions);
	const result: NavGroup[] = [];

	for (const group of visibleGroups) {
		const items = group.items.filter(
			(item) => !MOBILE_PRIMARY_HREFS.has(item.href),
		);
		if (items.length > 0) {
			result.push({ ...group, items });
		}
	}

	return result;
}

/**
 * Returns locked child navigation items from visible primary items (e.g. Ramadhan journal)
 * so they remain discoverable in the mobile "Lainnya" sheet.
 */
export function getMobileLockedItems(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
) {
	const visibleGroups = getVisibleNavGroups(role, effectivePermissions);
	const locked: NavChildItem[] = [];

	for (const group of visibleGroups) {
		for (const item of group.items) {
			if (!MOBILE_PRIMARY_HREFS.has(item.href) || !item.children?.length) {
				continue;
			}
			for (const child of item.children) {
				if (child.locked) {
					locked.push(child);
				}
			}
		}
	}

	return locked;
}

/**
 * Checks whether the current route belongs to any item inside the mobile "Lainnya" sheet.
 */
export function isMoreNavActive(
	moreGroups: readonly NavGroup[],
	pathname: string,
) {
	if (
		moreGroups.some((g) =>
			g.items.some((item) => isNavGroupActive(item, pathname)),
		)
	) {
		return true;
	}
	return QUICK_LINKS.some((link) => isNavActive(link, pathname));
}

/**
 * Filters navigation groups to items visible for the active user's role/permissions.
 * @param role Active user's role string.
 * @param effectivePermissions Precomputed effective permission scopes.
 * @returns Groups containing at least one accessible item.
 */
export function getVisibleNavGroups(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
) {
	const result: NavGroup[] = [];
	for (const group of NAV_GROUPS) {
		const items = group.items.filter(
			(item) => !item.scopes || canAny(role, effectivePermissions, item.scopes),
		);
		if (items.length > 0) {
			result.push({ ...group, items });
		}
	}
	return result;
}

/**
 * Checks whether a navigation item matches the current pathname.
 * @param item Navigation item definition.
 * @param pathname Current route pathname.
 */
export function isNavActive(
	item: Pick<NavItem, 'href' | 'matchExact'>,
	pathname: string,
) {
	if (item.matchExact) {
		return pathname === item.href;
	}
	return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function isNavGroupActive(item: NavItem, pathname: string) {
	if (
		item.children?.some(
			(child) => !child.locked && isNavActive(child, pathname),
		)
	) {
		return true;
	}
	return isNavActive(item, pathname);
}

export interface NavChildItem {
	label: string;
	href: string;
	icon?: Component<{ class?: string; stroke?: number }>;
	iconFilled?: Component<{ class?: string }>;
	locked?: boolean;
	matchExact?: boolean;
}

export interface NavItem {
	label: string;
	href: string;
	icon: Component<{ class?: string; stroke?: number }>;
	iconFilled?: Component<{ class?: string }>;
	scopes?: readonly string[];
	matchExact?: boolean;
	children?: readonly NavChildItem[];
}

export interface NavGroup {
	id: string;
	label?: string;
	items: readonly NavItem[];
}
