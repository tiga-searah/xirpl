<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconGridDots from '@tabler/icons-svelte-runes/icons/grid-dots';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import {
		formatShortClock,
		getIndonesianDayLabel,
		getWibDayKey,
		parseTimeMinutes,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import { getSubjectColor } from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson } from './types.js';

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

	const VIEW_OPTIONS = [
		{ mode: 'grid', label: 'Semua Hari', icon: IconGridDots },
		{ mode: 'timeline', label: 'Harian', icon: IconLayoutList },
	] as const;

	const auth = getAuthContext();
	const initialTodayKey = getWibDayKey(new Date());

	let now = $state<Date>(new Date());
	let activeDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === initialTodayKey)
			? initialTodayKey
			: 'monday',
	);
	let viewMode = $state<'timeline' | 'grid'>('grid');
	let isTransitioning = $state(false);
	let lessons = $state<ScheduleLesson[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let saving = $state(false);
	let draftItems = $state<
		{
			startPeriod: number;
			endPeriod: number;
			subject: string;
			teacherName: string;
			room: string;
		}[]
	>([]);

	let transitionTimerA: ReturnType<typeof setTimeout> | undefined;
	let transitionTimerB: ReturnType<typeof setTimeout> | undefined;

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.lessons.update',
		),
	);

	let liveDayKey = $derived(getWibDayKey(now));
	let liveDayLabel = $derived(getIndonesianDayLabel(liveDayKey));
	let liveClockString = $derived.by(() => {
		const wib = new Date(now.getTime() + WIB_OFFSET_MS);
		const hh = String(wib.getUTCHours()).padStart(2, '0');
		const mm = String(wib.getUTCMinutes()).padStart(2, '0');
		const ss = String(wib.getUTCSeconds()).padStart(2, '0');
		return `${hh}:${mm}:${ss}`;
	});
	let liveSecondsOfDay = $derived.by(() => {
		const wib = new Date(now.getTime() + WIB_OFFSET_MS);
		return (
			wib.getUTCHours() * 3600 + wib.getUTCMinutes() * 60 + wib.getUTCSeconds()
		);
	});
	let isViewingToday = $derived(activeDay === liveDayKey);

	let activeDayLabel = $derived(
		DAYS.find((item) => item.key === activeDay)?.label ?? activeDay,
	);

	let dayLessons = $derived(
		lessons
			.filter((item) => item.day === activeDay)
			.toSorted((a, b) => a.startPeriod - b.startPeriod),
	);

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

	let activeDayPeriods = $derived(
		dayLessons.reduce(
			(acc, item) => acc + Math.max(1, item.endPeriod - item.startPeriod + 1),
			0,
		),
	);

	let todayLessons = $derived(
		lessons
			.filter((item) => item.day === liveDayKey)
			.toSorted((a, b) => a.startPeriod - b.startPeriod),
	);

	let currentLiveLesson = $derived(
		todayLessons.find((lesson) =>
			isTimeInRange(lesson.startTime, lesson.endTime),
		) ?? null,
	);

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

	function isTimePassed(end: string | null | undefined): boolean {
		const endSec = parseTimeSeconds(end);
		if (endSec === null) return false;
		return liveSecondsOfDay >= endSec;
	}

	function getCountdown(endTime: string | null | undefined): string | null {
		const endSec = parseTimeSeconds(endTime);
		if (endSec === null) return null;
		const diff = endSec - liveSecondsOfDay;
		if (diff <= 0) return null;
		const hrs = Math.floor(diff / 3600);
		const mins = Math.floor((diff % 3600) / 60);
		const secs = diff % 60;
		if (hrs > 0) return `${hrs}j ${mins}m ${secs}d`;
		if (mins > 0) return `${mins}m ${secs}d`;
		return `${secs}d`;
	}

	function handleViewChange(nextMode: 'timeline' | 'grid') {
		if (viewMode === nextMode) return;
		clearTimeout(transitionTimerA);
		clearTimeout(transitionTimerB);
		isTransitioning = true;
		transitionTimerA = setTimeout(() => {
			viewMode = nextMode;
			transitionTimerB = setTimeout(() => {
				isTransitioning = false;
			}, 40);
		}, 180);
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.schedules.lessons.get();
			lessons = unwrapApi(response).data as ScheduleLesson[];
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
		draftItems = dayLessons.map((item) => ({
			startPeriod: item.startPeriod,
			endPeriod: item.endPeriod,
			subject: item.subject,
			teacherName: item.teacherName ?? '',
			room: item.room ?? '',
		}));
		editOpen = true;
	}

	function addDraftRow() {
		const lastEnd = draftItems.at(-1)?.endPeriod ?? 0;
		draftItems = [
			...draftItems,
			{
				startPeriod: lastEnd + 1,
				endPeriod: lastEnd + 2,
				subject: '',
				teacherName: '',
				room: '',
			},
		];
	}

	function removeDraftRow(index: number) {
		draftItems = draftItems.filter((_, idx) => idx !== index);
	}

	async function saveDraft(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const payload = draftItems
				.map((item) => ({
					day: activeDay,
					startPeriod: Number(item.startPeriod),
					endPeriod: Number(item.endPeriod),
					subject: item.subject.trim(),
					teacherName: item.teacherName.trim() || null,
					room: item.room.trim() || null,
				}))
				.filter((item) => item.subject);
			unwrapApi(
				await api.schedules.lessons.put({
					day: activeDay,
					items: payload,
				}),
			);
			toast.success(`Jadwal hari ${activeDayLabel} disimpan.`);
			editOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Jadwal gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});

	$effect(() => {
		now = new Date();
		const timer = setInterval(() => {
			now = new Date();
		}, 1000);
		return () => {
			clearInterval(timer);
			clearTimeout(transitionTimerA);
			clearTimeout(transitionTimerB);
		};
	});
</script>

<div class="flex flex-col gap-6">
	<!-- Compact Stats Strip -->
	<div
		class="grid grid-cols-3 divide-x divide-dashed divide-border border-y border-dashed border-border"
	>
		<div class="min-w-0 py-3.5 pr-4">
			<p class="text-muted-foreground text-xs font-medium">Hari Aktif</p>
			<div class="mt-0.5 flex flex-wrap items-center gap-2">
				<p class="text-foreground truncate text-lg font-semibold tabular-nums">
					{viewMode === 'grid' ? 'Senin–Jumat' : activeDayLabel}
				</p>
				{#if viewMode === 'timeline' && isViewingToday}
					<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">
						Hari Ini
					</Badge>
				{/if}
			</div>
		</div>
		<div class="min-w-0 px-4 py-3.5">
			<p class="text-muted-foreground text-xs font-medium">Mata Pelajaran</p>
			<p class="text-foreground mt-0.5 text-lg font-semibold tabular-nums">
				{viewMode === 'grid' ? lessons.length : dayLessons.length} mapel
			</p>
		</div>
		<div class="min-w-0 py-3.5 pl-4">
			<p class="text-muted-foreground text-xs font-medium">Total Jam</p>
			<p class="text-foreground mt-0.5 text-lg font-semibold tabular-nums">
				{viewMode === 'grid'
					? lessons.reduce(
							(acc, item) =>
								acc + Math.max(1, item.endPeriod - item.startPeriod + 1),
							0,
						)
					: activeDayPeriods}
				JP
			</p>
		</div>
	</div>

	<!-- Live Clock & Active Slot -->
	<div
		class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground"
	>
		<span>{liveDayLabel}</span>
		<span class="text-border">·</span>
		<span class="whitespace-nowrap tabular-nums">{liveClockString} WIB</span>
		{#if currentLiveLesson}
			{@const liveCountdown = getCountdown(currentLiveLesson.endTime)}
			<div
				class="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100"
			>
				<span class="size-1.5 shrink-0 rounded-full bg-amber-500"></span>
				<span class="max-w-44 truncate font-semibold">
					{currentLiveLesson.subject}
				</span>
				{#if liveCountdown}
					<span class="opacity-80 tabular-nums">· {liveCountdown}</span>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Day selector + Timeline/Grid toggle -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			{#if viewMode === 'timeline'}
				<ToggleGroup.Root
					type="single"
					value={activeDay}
					onValueChange={(value) => {
						if (value) activeDay = value as DayOfWeek;
					}}
					variant="outline"
					size="sm"
					spacing={1}
				>
					{#each DAYS as day (day.key)}
						<ToggleGroup.Item value={day.key}>{day.label}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<fieldset
				class="bg-muted/60 flex items-center gap-1 rounded-lg p-1"
				aria-label="Mode tampilan jadwal"
			>
				{#each VIEW_OPTIONS as option (option.mode)}
					{@const Icon = option.icon}
					{@const active = viewMode === option.mode}
					<button
						type="button"
						onclick={() => handleViewChange(option.mode)}
						aria-pressed={active}
						class={cn(
							'relative flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors outline-none',
							active
								? 'bg-background text-foreground shadow-xs'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<Icon class="size-4" />
						{option.label}
					</button>
				{/each}
			</fieldset>

			{#if canManage && viewMode === 'timeline'}
				<Button variant="outline" size="sm" onclick={openEditor}>
					<IconPencil data-icon="inline-start" />
					Atur {activeDayLabel}
				</Button>
			{/if}
		</div>
	</div>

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

	<div
		class={cn(
			'transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none',
			isTransitioning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100',
		)}
	>
		{#if loading && lessons.length === 0}
			<div class="flex flex-col gap-3">
				<Skeleton class="h-18 w-full rounded-2xl" />
				<Skeleton class="h-18 w-full rounded-2xl" />
				<Skeleton class="h-18 w-full rounded-2xl" />
			</div>
		{:else if viewMode === 'grid'}
			<!-- Desktop: class-board-style matrix table (rows = days, columns = periods) -->
			<div
				class="elevation-1 hidden overflow-hidden rounded-3xl border-2 border-border bg-card md:block"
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
								{@const isTodayRow = day.key === liveDayKey}
								{@const rowLine =
									dayIndex < lessonsByDay.length - 1 && 'border-b-2'}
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
											<Badge
												variant="default"
												class="mt-1 px-1.5 py-0 text-[10px]"
											>
												Hari Ini
											</Badge>
										{/if}
									</th>
									{#each buildTimetableCells(day.items) as cell (cell.period)}
										{#if cell.lesson}
											{@const lesson = cell.lesson}
											{@const color = getSubjectColor(lesson.subject)}
											{@const isSlotActive =
												isTodayRow &&
												isTimeInRange(lesson.startTime, lesson.endTime)}
											<td
												colspan={cell.span}
												class={cn(
													'border-l-2 border-border p-2 align-top transition-shadow',
													color.cellBg,
													rowLine,
													isSlotActive && 'ring-2 ring-brand ring-inset',
												)}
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
													{lesson.teacherName ?? 'Guru belum diisi'}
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
					{@const isTodayCard = day.key === liveDayKey}
					<section
						class={cn(
							'elevation-1 flex flex-col gap-3 rounded-3xl border-2 bg-card p-3',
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
									<Badge variant="default" class="px-1.5 py-0 text-[10px]">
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
								{@const color = getSubjectColor(lesson.subject)}
								{@const isSlotActive =
									isTodayCard &&
									isTimeInRange(lesson.startTime, lesson.endTime)}
								<div
									class={cn(
										'flex items-center gap-3.5 rounded-2xl border-2 border-border border-l-8 bg-card p-3.5 transition-colors',
										color.border,
										isSlotActive && 'bg-brand-soft/20',
									)}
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
											{lesson.teacherName ?? 'Guru belum diisi'}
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
		{:else if dayLessons.length === 0}
			<Empty.Root class="rounded-xl border border-dashed border-border py-10">
				<Empty.Header>
					<Empty.Media variant="icon"><IconClock /></Empty.Media>
					<Empty.Title>Belum ada pelajaran</Empty.Title>
					<Empty.Description>
						Jadwal pelajaran hari {activeDayLabel} belum diatur.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<div class="relative">
				<!-- Connecting Timeline Rail -->
				<div
					class="bg-border absolute top-5 bottom-5 left-3.5 w-0.5 md:left-4"
					aria-hidden="true"
				></div>

				<div class="divide-y divide-dashed divide-border">
					{#each dayLessons as lesson, index (lesson.id)}
						{@const isActive =
							isViewingToday && isTimeInRange(lesson.startTime, lesson.endTime)}
						{@const isPassed = isViewingToday && isTimePassed(lesson.endTime)}
						{@const countdown = isActive ? getCountdown(lesson.endTime) : null}

						<div
							class="relative py-4 pl-10 first:pt-1 md:pl-12"
							style={`animation-delay: ${index * 40}ms`}
						>
							<!-- Status Node -->
							<div
								class={cn(
									'absolute top-5 left-0 z-10 flex size-7 items-center justify-center rounded-full border-2 transition-colors md:size-8',
									isPassed
										? 'border-emerald-200 bg-emerald-500 text-white dark:border-emerald-900'
										: isActive
											? 'border-amber-200 bg-amber-400 text-amber-950 dark:border-amber-900'
											: 'border-border bg-background text-muted-foreground',
								)}
								aria-hidden="true"
							>
								{#if isPassed}
									<IconCheck class="size-3.5" stroke={3} />
								{:else if isActive}
									<IconClock class="size-3.5" stroke={2.5} />
								{:else}
									<span
										class="bg-muted-foreground size-1.5 rounded-full opacity-60"
									></span>
								{/if}
							</div>

							<div
								class={cn(
									'rounded-lg p-3 transition-colors sm:px-4',
									isActive
										? 'bg-brand-soft/35 dark:bg-brand/15'
										: isPassed
											? 'opacity-55'
											: 'hover:bg-muted/30',
								)}
							>
								<div
									class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"
								>
									<div class="min-w-0 flex-1">
										<p
											class="text-muted-foreground mb-1 text-xs font-medium tabular-nums"
										>
											{#if lesson.startTime && lesson.endTime}
												{formatShortClock(lesson.startTime)}–{formatShortClock(
													lesson.endTime,
												)}
												WIB
											{:else}
												Jam {lesson.startPeriod}–{lesson.endPeriod}
											{/if}
											<span class="mx-1.5 text-border">·</span>
											Jam
											{lesson.startPeriod === lesson.endPeriod
												? lesson.startPeriod
												: `${lesson.startPeriod}–${lesson.endPeriod}`}
										</p>
										<h3
											class="font-display text-lg font-semibold text-foreground sm:text-xl"
										>
											{lesson.subject}
										</h3>
										<div
											class="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
										>
											<span class="flex items-center gap-1.5">
												<IconUsers class="size-3.5 shrink-0" />
												<span class="truncate">
													{lesson.teacherName ?? 'Guru belum diisi'}
												</span>
											</span>
											{#if lesson.room}
												<span class="flex items-center gap-1">
													<IconMapPin class="size-3.5 shrink-0" />
													{lesson.room}
												</span>
											{/if}
											{#if isActive && !countdown}
												<span
													class="text-xs font-semibold text-amber-700 dark:text-amber-400"
												>
													Sedang Berlangsung
												</span>
											{/if}
										</div>
									</div>

									{#if countdown}
										<div
											class="shrink-0 rounded-lg bg-amber-100 px-3 py-1.5 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100"
										>
											<p class="text-[11px] font-medium opacity-80">
												Berakhir Dalam
											</p>
											<p class="text-base font-bold leading-tight tabular-nums">
												{countdown}
											</p>
										</div>
									{/if}
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>Atur Jadwal {activeDayLabel}</Dialog.Title>
			<Dialog.Description>
				Mengganti seluruh daftar pelajaran untuk hari {activeDayLabel}.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveDraft}>
			<div class="flex flex-col gap-3">
				{#each draftItems as item, index (index)}
					<div
						class="grid gap-2 border-b border-dashed border-border pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[72px_72px_1fr_1fr_100px_auto]"
					>
						<Input
							type="number"
							min={0}
							bind:value={item.startPeriod}
							aria-label="Jam mulai"
							placeholder="Mulai"
						/>
						<Input
							type="number"
							min={0}
							bind:value={item.endPeriod}
							aria-label="Jam selesai"
							placeholder="Selesai"
						/>
						<Input
							bind:value={item.subject}
							placeholder="Mata pelajaran"
							required
						/>
						<Input bind:value={item.teacherName} placeholder="Guru" />
						<Input bind:value={item.room} placeholder="Ruang" />
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Hapus baris"
							onclick={() => removeDraftRow(index)}
						>
							<IconTrash />
						</Button>
					</div>
				{/each}
			</div>

			<Button
				type="button"
				variant="outline"
				size="sm"
				class="w-fit"
				onclick={addDraftRow}
			>
				<IconPlus data-icon="inline-start" />
				Tambah
			</Button>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (editOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
