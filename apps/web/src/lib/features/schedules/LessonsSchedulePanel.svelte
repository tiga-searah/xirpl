<script lang="ts">
	import IconBook from '@tabler/icons-svelte-runes/icons/book';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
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
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import LessonScheduleEditorDialog from './LessonScheduleEditorDialog.svelte';
	import StatCard from './StatCard.svelte';
	import {
		getSubjectBorderStyle,
		getSubjectCellStyle,
		getSubjectColor,
		loadSubjectColorOverrides,
		saveSubjectColorOverride,
	} from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson, ScheduleSlot } from './types.js';

	interface TimetableCell {
		period: number;
		span: number;
		lesson: ScheduleLesson | null;
	}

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

	function buildTimetableCells(dayItems: ScheduleLesson[]): TimetableCell[] {
		const starts = new Map<number, ScheduleLesson>();
		for (const lesson of dayItems) {
			if (lesson.endPeriod < 1) continue;
			const from = Math.max(1, lesson.startPeriod);
			if (from > maxPeriod) continue;
			if (!starts.has(from)) {
				starts.set(from, lesson);
			}
		}

		const cells: TimetableCell[] = [];
		for (let period = 1; period <= maxPeriod; ) {
			const hit = starts.get(period);
			if (hit) {
				const from = Math.max(1, hit.startPeriod);
				const to = Math.min(maxPeriod, hit.endPeriod);
				const span = Math.max(1, to - from + 1);
				cells.push({ period, span, lesson: hit });
				period += span;
			} else {
				cells.push({ period, span: 1, lesson: null });
				period += 1;
			}
		}
		return cells;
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

	function openEditor() {
		editOpen = true;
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
	<!-- Reference-style 3 StatCards -->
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
			<Button variant="outline" size="sm" onclick={openEditor}>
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
		<div class="flex flex-col gap-3">
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
		</div>
	{:else}
		<!-- Desktop: class-board-style matrix table (rows = days, columns = periods) -->
		<div
			class="hidden overflow-hidden rounded-3xl border border-border bg-card md:block"
		>
			<div class="overflow-x-auto">
				<table class="w-full min-w-220 table-fixed border-collapse">
					<caption class="sr-only">
						Jadwal pelajaran satu minggu, baris hari dan kolom jam pelajaran
					</caption>
					<thead>
						<tr>
							<th
								scope="col"
								class="w-24 border-b-2 border-border bg-secondary p-3 text-left text-xs font-semibold text-muted-foreground"
							>
								Hari
							</th>
							{#each periodNumbers as period (period)}
								<th
									scope="col"
									class="border-b-2 border-l-2 border-border bg-secondary p-2.5 text-center text-base font-semibold text-foreground tabular-nums"
								>
									{period}
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each lessonsByDay as day, dayIndex (day.key)}
							{const isTodayRow = $derived(day.key === liveDayKey)}
							{const rowLine = $derived(
								dayIndex < lessonsByDay.length - 1 && 'border-b-2',
							)}
							<tr class="grid-row" style={`--delay: ${dayIndex * 50}ms`}>
								<th
									scope="row"
									class={cn(
										'border-border p-3 text-left align-middle',
										isTodayRow
											? 'bg-brand-soft/80 text-foreground dark:bg-brand/30 dark:text-brand-fg'
											: 'bg-brand-soft/45 text-foreground dark:bg-brand/15 dark:text-foreground',
										rowLine,
									)}
								>
									<span class="font-display block text-base font-semibold">
										{day.label}
									</span>
									{#if isTodayRow}
										<Badge variant="default" class="mt-1 px-1.5 py-0 text-xs">
											Hari Ini
										</Badge>
									{/if}
								</th>
								{#each buildTimetableCells(day.items) as cell (cell.period)}
									{#if cell.lesson}
										{const lesson = $derived(cell.lesson)}
										{const color = $derived(
											getSubjectColor(
												lesson.subject,
												colorOverrides,
												lesson.color,
											),
										)}
										{const isSlotActive = $derived(
											isTodayRow &&
												isTimeInRange(lesson.startTime, lesson.endTime),
										)}
										<td
											colspan={cell.span}
											class={cn(
												'border-l-2 border-border p-2 align-top transition-shadow',
												color.cellBg,
												rowLine,
												isSlotActive && 'ring-2 ring-brand ring-inset',
											)}
											style={getSubjectCellStyle(color)}
										>
											<p
												class={cn(
													'text-center text-sm leading-tight font-semibold text-balance',
													color.text,
												)}
											>
												{lesson.subject}
											</p>
											<p
												class={cn(
													'mt-1 text-center text-xs leading-tight font-medium text-balance',
													color.mutedText,
												)}
											>
												{lesson.teacher?.displayName ?? 'Guru belum diisi'}
											</p>
											{#if lesson.room}
												<p
													class={cn(
														'mt-2 flex items-center justify-center gap-1 text-xs font-medium',
														color.mutedText,
													)}
												>
													<IconMapPin class="size-3 shrink-0" />
													<span>{lesson.room}</span>
												</p>
											{/if}
										</td>
									{:else}
										<td
											class={cn(
												'border-l-2 border-border bg-secondary/40',
												rowLine,
											)}
										></td>
									{/if}
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>

		<!-- Mobile: stacked per-day cards with left accent stripe -->
		<div class="flex flex-col gap-5 md:hidden">
			{#each lessonsByDay as day, dayIndex (day.key)}
				{const isTodayCard = $derived(day.key === liveDayKey)}
				<section
					class={cn(
						'flex flex-col gap-3 rounded-3xl border bg-card p-3',
						isTodayCard ? 'border-brand/60' : 'border-border',
					)}
					style={`--delay: ${dayIndex * 50}ms`}
				>
					<div
						class={cn(
							'flex items-center justify-between rounded-2xl border-2 border-border px-4 py-3',
							isTodayCard
								? 'bg-brand-soft/80 dark:bg-brand/30'
								: 'bg-brand-soft/45 dark:bg-brand/15',
						)}
					>
						<div class="flex items-center gap-2">
							<h3 class="font-display text-lg font-semibold text-foreground">
								{day.label}
							</h3>
							{#if isTodayCard}
								<Badge variant="default" class="px-1.5 py-0 text-xs">
									Hari Ini
								</Badge>
							{/if}
						</div>
						<span
							class="text-xs font-medium text-muted-foreground tabular-nums"
						>
							{day.items.length} mapel
						</span>
					</div>

					{#if day.items.length === 0}
						<p
							class="py-4 text-center text-xs font-medium text-muted-foreground"
						>
							Belum ada pelajaran.
						</p>
					{:else}
						{#each day.items as lesson (lesson.id)}
							{const color = $derived(
								getSubjectColor(lesson.subject, colorOverrides, lesson.color),
							)}
							{const isSlotActive = $derived(
								isTodayCard && isTimeInRange(lesson.startTime, lesson.endTime),
							)}
							<div
								class={cn(
									'flex items-center gap-3.5 rounded-2xl border-2 border-border border-l-8 bg-card p-3.5 transition-colors',
									color.border,
									isSlotActive && 'bg-brand-soft/20',
								)}
								style={getSubjectBorderStyle(color)}
							>
								<span
									class="w-16 shrink-0 text-sm font-semibold text-foreground tabular-nums"
								>
									{#if lesson.startTime && lesson.endTime}
										{formatShortClock(lesson.startTime)}
										<span
											class="block text-xs font-medium text-muted-foreground tabular-nums"
										>
											{formatShortClock(lesson.endTime)}
										</span>
									{:else}
										Jam {lesson.startPeriod}
										{#if lesson.endPeriod !== lesson.startPeriod}
											<span
												class="block text-xs font-medium text-muted-foreground tabular-nums"
											>
												s/d {lesson.endPeriod}
											</span>
										{/if}
									{/if}
								</span>
								<div class="flex min-w-0 flex-1 flex-col">
									<span
										class="text-sm leading-tight font-semibold text-foreground"
									>
										{lesson.subject}
									</span>
									<span
										class="truncate text-xs font-medium text-muted-foreground"
									>
										{lesson.teacher?.displayName ?? 'Guru belum diisi'}
									</span>
								</div>
								{#if lesson.room}
									<span
										class="flex shrink-0 items-center gap-1 rounded-full border-2 border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
									>
										<IconMapPin class="size-3.5" />
										{lesson.room}
									</span>
								{/if}
							</div>
						{/each}
					{/if}
				</section>
			{/each}
		</div>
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
