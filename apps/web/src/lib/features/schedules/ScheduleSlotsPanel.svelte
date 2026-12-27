<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSchool from '@tabler/icons-svelte-runes/icons/school';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import TimePicker from '#lib/components/shared/TimePicker.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import {
		formatShortClock,
		getIndonesianDayLabel,
		getWibDayKey,
		parseTimeMinutes,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import type { DayOfWeek, ScheduleLesson, ScheduleSlot } from './types.js';
	import WeekendView from './WeekendView.svelte';

	const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

	const DAYS = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	] as const;

	const SLOT_TYPE_META = {
		lesson: { label: 'Pelajaran', variant: 'secondary' },
		break: { label: 'Istirahat', variant: 'warning' },
		activity: { label: 'Kegiatan', variant: 'outline' },
	} as const;

	const auth = getAuthContext();
	const initialTodayKey = getWibDayKey(new Date());

	let now = $state<Date>(new Date());
	let editorDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === initialTodayKey)
			? initialTodayKey
			: 'monday',
	);
	let slots = $state<ScheduleSlot[]>([]);
	let lessons = $state<ScheduleLesson[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let saving = $state(false);
	let draftSlots = $state<DraftSlot[]>([]);

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.lessons.update',
		),
	);
	let liveDayKey = $derived(getWibDayKey(now));
	let liveClockString = $derived.by(() => {
		const wib = new Date(now.getTime() + WIB_OFFSET_MS);
		const hh = String(wib.getUTCHours()).padStart(2, '0');
		const mm = String(wib.getUTCMinutes()).padStart(2, '0');
		return `${hh}:${mm}`;
	});
	let liveSecondsOfDay = $derived.by(() => {
		const wib = new Date(now.getTime() + WIB_OFFSET_MS);
		return (
			wib.getUTCHours() * 3600 + wib.getUTCMinutes() * 60 + wib.getUTCSeconds()
		);
	});
	let isTodayWeekend = $derived(
		liveDayKey === 'saturday' || liveDayKey === 'sunday',
	);
	let todayDayLabel = $derived(getIndonesianDayLabel(liveDayKey));
	let editorDayLabel = $derived(
		DAYS.find((item) => item.key === editorDay)?.label ?? editorDay,
	);
	let daySlots = $derived(
		slots
			.filter((item) => item.day === liveDayKey)
			.toSorted((a, b) => a.sortOrder - b.sortOrder),
	);
	let lessonSlotCount = $derived(
		daySlots.filter((item) => item.slotType === 'lesson').length,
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

	function findLessonForSlot(
		day: DayOfWeek,
		periodNumber: number | null,
	): ScheduleLesson | null {
		if (periodNumber === null || !Number.isFinite(periodNumber)) return null;
		return (
			lessons.find(
				(item) =>
					item.day === day &&
					item.startPeriod <= periodNumber &&
					periodNumber <= item.endPeriod,
			) ?? null
		);
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const [slotsRes, lessonsRes] = await Promise.all([
				api.schedules.slots.get(),
				api.schedules.lessons.get(),
			]);
			slots = unwrapApi(slotsRes).data;
			lessons = unwrapApi(lessonsRes).data as ScheduleLesson[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Template jam bel belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function loadDraftForDay(day: DayOfWeek) {
		const source = slots
			.filter((item) => item.day === day)
			.toSorted((a, b) => a.sortOrder - b.sortOrder);
		draftSlots = source.map((item) => ({
			key: item.id,
			slotType: item.slotType,
			periodNumber: item.periodNumber === null ? '' : String(item.periodNumber),
			label: item.label,
			startTime: formatShortClock(item.startTime),
			endTime: formatShortClock(item.endTime),
			note: item.note ?? '',
		}));
	}

	function openEditor() {
		loadDraftForDay(editorDay);
		editOpen = true;
	}

	function handleEditorDayChange(nextDay: string) {
		if (!DAYS.some((item) => item.key === nextDay)) return;
		editorDay = nextDay as DayOfWeek;
		loadDraftForDay(editorDay);
	}

	function addRow() {
		const prevEnd = draftSlots.at(-1)?.endTime || '07:00';
		const nextPeriod =
			draftSlots.filter((item) => item.slotType === 'lesson').length + 1;
		draftSlots = [
			...draftSlots,
			{
				key: `new-${crypto.randomUUID()}`,
				slotType: 'lesson',
				periodNumber: String(nextPeriod),
				label: `Jam ${nextPeriod}`,
				startTime: prevEnd,
				endTime: prevEnd,
				note: '',
			},
		];
	}

	function moveRow(index: number, delta: number) {
		const next = index + delta;
		if (next < 0 || next >= draftSlots.length) return;
		const copy = [...draftSlots];
		const current = copy[index];
		const target = copy[next];
		if (!current || !target) return;
		copy[index] = target;
		copy[next] = current;
		draftSlots = copy;
	}

	function removeRow(index: number) {
		draftSlots = draftSlots.filter((_, idx) => idx !== index);
	}

	async function saveSlots(event: SubmitEvent) {
		event.preventDefault();
		const targetDay = editorDay;
		const targetLabel =
			DAYS.find((item) => item.key === targetDay)?.label ?? targetDay;
		saving = true;
		try {
			unwrapApi(
				await api.schedules.slots.put({
					day: targetDay,
					items: draftSlots.map((item, idx) => ({
						day: targetDay,
						slotType: item.slotType,
						periodNumber:
							item.slotType === 'lesson' && item.periodNumber.trim() !== ''
								? Number(item.periodNumber)
								: null,
						label: item.label.trim(),
						startTime: item.startTime.trim().slice(0, 5),
						endTime: item.endTime.trim().slice(0, 5),
						note: item.note.trim() || null,
						sortOrder: idx,
					})),
				}),
			);
			toast.success(`Template jam bel ${targetLabel} disimpan.`);
			editOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal menyimpan template jam bel.',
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
		};
	});

	interface DraftSlot {
		key: string;
		slotType: 'lesson' | 'break' | 'activity';
		periodNumber: string;
		label: string;
		startTime: string;
		endTime: string;
		note: string;
	}
</script>

<div class="mx-auto flex w-full max-w-4xl flex-col gap-6">
	<!-- Reference-style top pill row -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap gap-3">
			<div
				class="pill-enter flex items-center gap-2 rounded-2xl border-2 border-border bg-card px-4 py-2 text-foreground"
				style="--delay: 60ms;"
			>
				<IconCalendar class="h-5 w-5 text-muted-foreground" />
				<span class="text-sm font-medium">{todayDayLabel}</span>
			</div>
			<div
				class="pill-enter flex items-center gap-2 rounded-2xl border-2 border-border bg-card px-4 py-2 text-foreground"
				style="--delay: 120ms;"
			>
				<IconClock class="h-5 w-5 text-muted-foreground" />
				<span class="text-sm font-medium whitespace-nowrap tabular-nums">
					{liveClockString} WIB
				</span>
			</div>
			{#if !isTodayWeekend}
				<div
					class="pill-enter flex items-center gap-2 rounded-2xl border-2 border-border bg-card px-4 py-2 text-foreground"
					style="--delay: 180ms;"
				>
					<IconSchool class="h-5 w-5 text-muted-foreground" />
					<span class="text-sm font-medium tabular-nums">
						{lessonSlotCount} Jam Pelajaran
					</span>
				</div>
			{/if}
		</div>

		{#if canManage}
			<Button variant="outline" size="sm" onclick={openEditor}>
				<IconPencil data-icon="inline-start" />
				Atur Jam Bel
			</Button>
		{/if}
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

	{#if loading && slots.length === 0}
		<div class="flex flex-col gap-6">
			<Skeleton class="h-28 w-full rounded-3xl" />
			<Skeleton class="h-28 w-full rounded-3xl" />
			<Skeleton class="h-28 w-full rounded-3xl" />
		</div>
	{:else if isTodayWeekend}
		<WeekendView dayWeekend={todayDayLabel} />
	{:else if daySlots.length === 0}
		<Empty.Root class="rounded-3xl border-2 border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconClock /></Empty.Media>
				<Empty.Title>Belum ada template jam bel</Empty.Title>
				<Empty.Description>
					Template jam pelajaran, istirahat, dan kegiatan hari {todayDayLabel}
					belum diatur.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="relative space-y-4">
			<!-- Title -->
			<div class="day-title-enter mb-8 flex items-center gap-3">
				<h2
					class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
				>
					{todayDayLabel}
				</h2>
				<Badge variant="secondary" class="px-2 py-0.5 text-xs">
					Hari Ini
				</Badge>
			</div>

			<div class="relative">
				<!-- Connecting Line -->
				<div
					class="absolute top-4 bottom-4 left-5 w-1 bg-secondary sm:left-6 md:left-8"
					aria-hidden="true"
				></div>

				<div class="space-y-8">
					{#each daySlots as slot, index (slot.id)}
						{const isActive = $derived(
							isTimeInRange(slot.startTime, slot.endTime),
						)}
						{const isPassed = $derived(isTimePassed(slot.endTime))}
						{const countdown = $derived(
							isActive ? getCountdown(slot.endTime) : null,
						)}

						<div
							class="timeline-item relative pl-12 sm:pl-14 md:pl-20"
							style={`--delay: ${150 + index * 50}ms`}
						>
							<!-- Status Node -->
							<div
								class={cn(
									'absolute top-2 left-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border-4 transition-colors sm:left-3 md:left-4 md:h-10 md:w-10',
									isPassed
										? 'border-emerald-200 bg-emerald-500 text-white dark:border-emerald-900'
										: isActive
											? 'border-amber-200 bg-warning text-slate-950 dark:border-amber-900'
											: 'border-border bg-secondary text-muted-foreground',
								)}
								aria-hidden="true"
							>
								{#if isPassed}
									<IconCheck class="h-5 w-5 md:h-6 md:w-6" stroke={3} />
								{:else if isActive}
									<IconClock class="h-5 w-5 md:h-6 md:w-6" stroke={3} />
								{:else}
									<div
										class="h-2 w-2 rounded-full bg-muted-foreground opacity-60"
									></div>
								{/if}
							</div>

							{#if slot.slotType === 'break'}
								<div
									class={cn(
										'rounded-3xl border p-4 transition-colors',
										isActive
											? 'border-warning bg-warning-soft dark:bg-amber-400/15'
											: 'border-border bg-secondary',
										isPassed && 'opacity-50',
									)}
								>
									<div
										class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
									>
										<div class="flex items-center gap-4">
											<div
												class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-emerald-100 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
											>
												<svg
													xmlns="http://www.w3.org/2000/svg"
													viewBox="0 0 24 24"
													width="19"
													height="19"
													fill="none"
													stroke="currentColor"
													stroke-width="2"
													stroke-linecap="round"
													stroke-linejoin="round"
													class="h-5 w-5 opacity-90"
													aria-hidden="true"
												>
													<path
														fill="none"
														d="M6 16h4l-4 4h4M4 4h7l-7 8h7m3-3h6l-6 6h6"
													/>
												</svg>
											</div>
											<div>
												<div
													class="text-xs font-medium text-muted-foreground tabular-nums"
												>
													{formatShortClock(slot.startTime)} -
													{formatShortClock(slot.endTime)}
												</div>
												<h3 class="text-lg font-semibold text-foreground">
													{slot.label}
												</h3>
												{#if slot.note}
													<p class="text-xs text-muted-foreground">
														{slot.note}
													</p>
												{/if}
											</div>
										</div>
										{#if isActive}
											<div
												class="elevation-1 flex h-10 shrink-0 items-center gap-2 rounded-full border-transparent bg-warning px-4 text-xs font-medium text-slate-950"
											>
												<span class="h-2 w-2 rounded-full bg-slate-950"></span>
												Saatnya Istirahat
											</div>
										{/if}
									</div>
								</div>
							{:else if slot.slotType === 'activity'}
								<div
									class={cn(
										'rounded-3xl border p-5 transition-colors md:p-6',
										isActive
											? 'border-brand bg-brand-soft/40 dark:bg-brand/15'
											: 'border-border bg-card',
										isPassed && 'opacity-50',
									)}
								>
									<div
										class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
									>
										<div class="flex-1">
											<div
												class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
											>
												{formatShortClock(slot.startTime)} -
												{formatShortClock(slot.endTime)}
											</div>
											<h3
												class="font-display mb-2 text-2xl font-semibold text-foreground"
											>
												{slot.label}
											</h3>
											{#if slot.note}
												<p
													class="flex items-center gap-2 font-medium text-muted-foreground"
												>
													<IconUsers class="h-5 w-5 shrink-0" />
													{slot.note}
												</p>
											{/if}
										</div>

										{#if countdown}
											<div
												class="elevation-1 shrink-0 rounded-2xl border-transparent bg-warning p-4 text-slate-950"
											>
												<div class="text-xs font-medium opacity-80">
													Berakhir Dalam
												</div>
												<div class="text-xl font-semibold tabular-nums">
													{countdown}
												</div>
											</div>
										{/if}
									</div>

									<div class="flex flex-wrap items-center gap-3">
										<div
											class="rounded-full border-2 border-border bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground"
										>
											Jam 0
										</div>
										<div
											class="flex items-center gap-2 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
										>
											Kegiatan
										</div>
									</div>
								</div>
							{:else}
								{const matchedLesson = $derived(
									findLessonForSlot(liveDayKey, slot.periodNumber),
								)}
								<div
									class={cn(
										'rounded-3xl border p-5 transition-colors md:p-6',
										isActive
											? 'border-brand bg-brand-soft/40 dark:bg-brand/15'
											: 'border-border bg-card',
										isPassed && 'opacity-50',
									)}
								>
									<div
										class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
									>
										<div class="flex-1">
											<div
												class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
											>
												{formatShortClock(slot.startTime)} -
												{formatShortClock(slot.endTime)}
											</div>
											<h3
												class="font-display mb-2 text-2xl font-semibold text-foreground"
											>
												{matchedLesson?.subject ?? slot.label}
											</h3>
											{#if matchedLesson?.teacher || slot.note}
												<p
													class="flex items-center gap-2 font-medium text-muted-foreground"
												>
													<IconUsers class="h-5 w-5 shrink-0" />
													{matchedLesson?.teacher?.displayName ?? slot.note}
												</p>
											{/if}
										</div>

										{#if countdown}
											<div
												class="elevation-1 shrink-0 rounded-2xl border-transparent bg-warning p-4 text-slate-950"
											>
												<div class="text-xs font-medium opacity-80">
													Berakhir Dalam
												</div>
												<div class="text-xl font-semibold tabular-nums">
													{countdown}
												</div>
											</div>
										{/if}
									</div>

									<div class="flex flex-wrap items-center gap-3">
										{#if slot.periodNumber !== null}
											<div
												class="rounded-full border-2 border-border bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground tabular-nums"
											>
												Jam {slot.periodNumber}
											</div>
										{/if}
										{#if matchedLesson?.room}
											<div
												class="flex items-center gap-1.5 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
											>
												<IconMapPin class="h-4 w-4 shrink-0" />
												{matchedLesson.room}
											</div>
										{:else}
											<div
												class="flex items-center gap-2 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
											>
												Pelajaran
											</div>
										{/if}
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header>
			<div class="flex flex-wrap items-center justify-between gap-3 pr-6">
				<div>
					<Dialog.Title>Atur Jam Bel {editorDayLabel}</Dialog.Title>
					<Dialog.Description>Format 24 jam HH:mm WIB</Dialog.Description>
				</div>
				<Select.Root
					type="single"
					value={editorDay}
					onValueChange={handleEditorDayChange}
				>
					<Select.Trigger size="sm" aria-label="Pilih hari">
						{editorDayLabel}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each DAYS as day (day.key)}
								<Select.Item value={day.key} label={day.label}>
									{day.label}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveSlots}>
			{#if draftSlots.length === 0}
				<p
					class="rounded-xl border border-border bg-muted/30 py-10 text-center text-sm text-muted-foreground"
				>
					Belum ada slot jam bel
				</p>
			{:else}
				<div class="overflow-hidden rounded-xl border border-border">
					<div
						class="hidden grid-cols-[28px_116px_56px_1fr_92px_92px_1fr_88px] items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground lg:grid"
					>
						<span class="text-center">#</span>
						<span>Tipe</span>
						<span class="text-center">Ke</span>
						<span>Label</span>
						<span>Mulai</span>
						<span>Selesai</span>
						<span>Catatan</span>
						<span class="sr-only">Aksi</span>
					</div>

					<div class="divide-y divide-border/70">
						{#each draftSlots as row, index (row.key)}
							{const draftMatchedLesson = $derived(
								row.slotType === 'lesson' && row.periodNumber.trim() !== ''
									? findLessonForSlot(editorDay, Number(row.periodNumber))
									: null,
							)}
							<div class="flex flex-col gap-1.5 px-3 py-2.5">
								<div
									class="grid grid-cols-2 items-center gap-2 lg:grid-cols-[28px_116px_56px_1fr_92px_92px_1fr_88px]"
								>
									<span
										class="hidden text-center font-mono text-xs text-muted-foreground tabular-nums lg:block"
									>
										{index + 1}
									</span>

									<Select.Root
										type="single"
										value={row.slotType}
										onValueChange={(value) => {
											if (
												value === 'lesson' ||
												value === 'break' ||
												value === 'activity'
											) {
												row.slotType = value;
											}
										}}
									>
										<Select.Trigger
											id={`slot-type-${row.key}`}
											size="sm"
											aria-label={`Tipe slot ${index + 1}`}
											class="w-full"
										>
											{SLOT_TYPE_META[row.slotType].label}
										</Select.Trigger>
										<Select.Content>
											<Select.Group>
												<Select.Item value="lesson" label="Pelajaran">
													Pelajaran
												</Select.Item>
												<Select.Item value="break" label="Istirahat">
													Istirahat
												</Select.Item>
												<Select.Item value="activity" label="Kegiatan">
													Kegiatan
												</Select.Item>
											</Select.Group>
										</Select.Content>
									</Select.Root>

									<Input
										id={`slot-period-${row.key}`}
										type="number"
										min="0"
										disabled={row.slotType !== 'lesson'}
										bind:value={row.periodNumber}
										placeholder="-"
										aria-label={`Jam ke slot ${index + 1}`}
										class="h-8 px-2 text-center tabular-nums"
									/>

									<Input
										id={`slot-label-${row.key}`}
										required
										bind:value={row.label}
										placeholder="Jam 1"
										aria-label={`Label slot ${index + 1}`}
										class="col-span-2 h-8 lg:col-span-1"
									/>

									<TimePicker
										id={`slot-start-${row.key}`}
										bind:value={row.startTime}
									/>

									<TimePicker
										id={`slot-end-${row.key}`}
										bind:value={row.endTime}
									/>

									<Input
										id={`slot-note-${row.key}`}
										bind:value={row.note}
										placeholder="Catatan"
										aria-label={`Catatan slot ${index + 1}`}
										class="col-span-2 h-8 lg:col-span-1"
									/>

									<div
										class="col-span-2 flex items-center justify-end gap-0.5 lg:col-span-1"
									>
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														type="button"
														variant="ghost"
														size="icon-xs"
														aria-label="Naikkan slot"
														disabled={index === 0}
														onclick={() => moveRow(index, -1)}
													>
														<IconArrowUp stroke={1.75} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>Naikkan</Tooltip.Content>
										</Tooltip.Root>
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														type="button"
														variant="ghost"
														size="icon-xs"
														aria-label="Turunkan slot"
														disabled={index === draftSlots.length - 1}
														onclick={() => moveRow(index, 1)}
													>
														<IconArrowDown stroke={1.75} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>Turunkan</Tooltip.Content>
										</Tooltip.Root>
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														type="button"
														variant="ghost"
														size="icon-xs"
														aria-label="Hapus slot"
														class="text-muted-foreground hover:text-destructive"
														onclick={() => removeRow(index)}
													>
														<IconTrash stroke={1.75} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>Hapus</Tooltip.Content>
										</Tooltip.Root>
									</div>
								</div>

								{#if draftMatchedLesson}
									<p
										class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground lg:pl-9"
									>
										<span class="font-medium text-foreground">
											{draftMatchedLesson.subject}
										</span>
										{#if draftMatchedLesson.teacher}
											<span>· {draftMatchedLesson.teacher.displayName}</span>
										{/if}
										{#if draftMatchedLesson.room}
											<span>· {draftMatchedLesson.room}</span>
										{/if}
									</p>
								{/if}
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<Dialog.Footer
				class="flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center"
			>
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="sm:mr-auto"
					onclick={addRow}
				>
					<IconPlus data-icon="inline-start" stroke={1.75} />
					Tambah slot
				</Button>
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
					{:else}
						<IconDeviceFloppy data-icon="inline-start" stroke={1.75} />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<style>
	@keyframes fade-rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.pill-enter {
		animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--delay, 0ms);
	}

	.day-title-enter {
		animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both;
	}

	.timeline-item {
		animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--delay, 150ms);
	}
</style>
