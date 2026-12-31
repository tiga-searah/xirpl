<script lang="ts">
	import IconBook from '@tabler/icons-svelte-runes/icons/book';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		formatShortClock,
		getWibDayKey,
		parseTimeMinutes,
	} from '#lib/features/home/schedule-clock.js';
	import {
		flattenStructure,
		type StructureNode,
	} from '#lib/features/members/tree.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import LessonScheduleEditorDialog from './LessonScheduleEditorDialog.svelte';
	import LessonsMobileCards from './LessonsMobileCards.svelte';
	import LessonsTimetableGrid from './LessonsTimetableGrid.svelte';
	import StatCard from './StatCard.svelte';
	import {
		loadSubjectColorOverrides,
		saveSubjectColorOverride,
	} from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson, ScheduleSlot } from './types.js';

	const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
	const DEFAULT_TIMETABLE_PERIODS = 11;

	const DAYS: { key: DayOfWeek; label: string }[] = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	];

	const auth = getAuthContext();
	const initialTodayKey = getWibDayKey(new Date());

	let now = $state<Date>(new Date());
	let editDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === initialTodayKey)
			? initialTodayKey
			: 'monday',
	);
	let lessons = $state<ScheduleLesson[]>([]);
	let slots = $state<ScheduleSlot[]>([]);
	let colorOverrides = $state<Record<string, string>>({});
	let waliKelasName = $state<string | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.lessons.update',
		),
	);

	let liveDayKey = $derived(getWibDayKey(now));
	let liveSecondsOfDay = $derived.by(() => {
		const wib = new Date(now.getTime() + WIB_OFFSET_MS);
		return (
			wib.getUTCHours() * 3600 + wib.getUTCMinutes() * 60 + wib.getUTCSeconds()
		);
	});

	let lessonsByDay = $derived(
		DAYS.map((day) => ({
			...day,
			items: lessons
				.filter((item) => item.day === day.key)
				.toSorted((a, b) => a.startPeriod - b.startPeriod),
		})),
	);

	let maxPeriod = $derived(
		Math.max(
			DEFAULT_TIMETABLE_PERIODS,
			...lessons.map((item) => item.endPeriod),
		),
	);

	let periodNumbers = $derived(
		Array.from({ length: maxPeriod }, (_, idx) => idx + 1),
	);

	let uniqueSubjectCount = $derived(
		new Set(lessons.map((item) => item.subject.trim().toLowerCase())).size,
	);

	let lessonTimeRange = $derived.by(() => {
		const starts = lessons
			.map((item) => item.startTime)
			.filter((value): value is string => Boolean(value))
			.map((value) => formatShortClock(value));
		const ends = lessons
			.map((item) => item.endTime)
			.filter((value): value is string => Boolean(value))
			.map((value) => formatShortClock(value));
		if (starts.length === 0 || ends.length === 0) {
			const totalJp = lessons.reduce(
				(acc, item) => acc + Math.max(1, item.endPeriod - item.startPeriod + 1),
				0,
			);
			return `${totalJp} JP / Minggu`;
		}
		starts.sort();
		ends.sort();
		return `${starts[0]} – ${ends[ends.length - 1]} WIB`;
	});

	function parseTimeSeconds(value: string | null | undefined): number | null {
		if (!value) return null;
		const minutes = parseTimeMinutes(value);
		if (minutes === null) return null;
		const parts = value.split(':');
		const secs = parts.length >= 3 ? Number(parts[2]) : 0;
		return minutes * 60 + (Number.isFinite(secs) ? secs : 0);
	}

	function isTimeInRange(
		start: string | null | undefined,
		end: string | null | undefined,
	): boolean {
		const startSec = parseTimeSeconds(start);
		const endSec = parseTimeSeconds(end);
		if (startSec === null || endSec === null) return false;
		return liveSecondsOfDay >= startSec && liveSecondsOfDay < endSec;
	}

	function resolveWaliKelasName(roots: StructureNode[]): string | null {
		const nodes = flattenStructure(roots);
		const exact = nodes.find(
			(node) => node.title.trim().toLowerCase() === 'wali kelas',
		);
		if (exact?.user?.displayName) return exact.user.displayName;
		const partial = nodes.find((node) =>
			node.title.trim().toLowerCase().includes('wali kelas'),
		);
		return partial?.user?.displayName ?? null;
	}

	function handleColorChange(subject: string, presetKey: string | null) {
		colorOverrides = saveSubjectColorOverride(
			subject,
			presetKey,
			colorOverrides,
		);
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const [lessonsRes, slotsRes, structureRes] = await Promise.all([
				api.schedules.lessons.get(),
				api.schedules.slots.get().catch(() => null),
				api.users.structure.get().catch(() => null),
			]);
			lessons = unwrapApi(lessonsRes).data as ScheduleLesson[];
			if (slotsRes) {
				try {
					slots = unwrapApi(slotsRes).data as ScheduleSlot[];
				} catch {
					slots = [];
				}
			}
			if (structureRes) {
				try {
					const roots = unwrapApi(structureRes).data as StructureNode[];
					waliKelasName = resolveWaliKelasName(roots);
				} catch {
					waliKelasName = null;
				}
			}
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Jadwal pelajaran belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		colorOverrides = loadSubjectColorOverrides();
		void load();
	});

	$effect(() => {
		now = new Date();
		const timer = setInterval(() => {
			now = new Date();
		}, 60_000);
		return () => clearInterval(timer);
	});
</script>

<div class="flex flex-col gap-6">
	<div class="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
		<StatCard
			icon={IconUsers}
			label="Wali Kelas"
			value={waliKelasName ?? '—'}
			color="blue"
		/>
		<StatCard
			icon={IconClock}
			label="Jam Pelajaran"
			value={lessonTimeRange}
			color="indigo"
		/>
		<StatCard
			icon={IconBook}
			label="Total Pelajaran"
			value={`${uniqueSubjectCount} Mata Pelajaran`}
			color="purple"
		/>
	</div>

	{#if canManage}
		<div class="flex justify-end">
			<Button variant="outline" onclick={() => (editOpen = true)}>
				<IconPencil data-icon="inline-start" />
				Atur Jadwal
			</Button>
		</div>
	{/if}

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if loading && lessons.length === 0}
		<div class="anim-stagger flex flex-col gap-3">
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
		</div>
	{:else}
		<LessonsTimetableGrid
			{lessonsByDay}
			{periodNumbers}
			{maxPeriod}
			{liveDayKey}
			{colorOverrides}
			{isTimeInRange}
		/>
		<LessonsMobileCards
			{lessonsByDay}
			{liveDayKey}
			{colorOverrides}
			{isTimeInRange}
		/>
	{/if}
</div>

<LessonScheduleEditorDialog
	bind:open={editOpen}
	initialDay={editDay}
	{lessons}
	{slots}
	{colorOverrides}
	onColorChange={handleColorChange}
	onSaved={load}
/>
