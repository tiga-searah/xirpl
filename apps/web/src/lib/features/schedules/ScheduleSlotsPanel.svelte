<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconCoffee from '@tabler/icons-svelte-runes/icons/coffee';
	import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import IconTable from '@tabler/icons-svelte-runes/icons/table';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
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
	import * as Table from '#lib/components/ui/table/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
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
	import type { DayOfWeek, ScheduleSlot } from './types.js';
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

	const VIEW_OPTIONS = [
		{ mode: 'timeline', label: 'Timeline', icon: IconLayoutList },
		{ mode: 'table', label: 'Tabel', icon: IconTable },
	] as const;

	const auth = getAuthContext();
	const initialTodayKey = getWibDayKey(new Date());
	const initialIsWeekend =
		initialTodayKey === 'saturday' || initialTodayKey === 'sunday';

	let now = $state<Date>(new Date());
	let activeDay = $state<DayOfWeek>(
		initialIsWeekend
			? initialTodayKey
			: DAYS.some((item) => item.key === initialTodayKey)
				? initialTodayKey
				: 'monday',
	);
	let viewMode = $state<'timeline' | 'table'>('timeline');
	let slots = $state<ScheduleSlot[]>([]);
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
	let isActiveDayWeekend = $derived(
		activeDay === 'saturday' || activeDay === 'sunday',
	);
	let isViewingToday = $derived(activeDay === liveDayKey);
	let activeDayLabel = $derived(
		DAYS.find((item) => item.key === activeDay)?.label ??
			getIndonesianDayLabel(activeDay),
	);
	let editorDay = $derived<DayOfWeek>(
		isActiveDayWeekend ? 'monday' : activeDay,
	);
	let daySlots = $derived(
		slots
			.filter((item) => item.day === activeDay)
			.toSorted((a, b) => a.sortOrder - b.sortOrder),
	);
	let activeSlot = $derived(
		isViewingToday && !isActiveDayWeekend
			? (daySlots.find((slot) => isTimeInRange(slot.startTime, slot.endTime)) ??
					null)
			: null,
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

	async function load() {
		loading = true;
		error = null;
		try {
			slots = unwrapApi(await api.schedules.slots.get()).data;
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

	function openEditor() {
		const targetDay = editorDay;
		if (activeDay !== targetDay) {
			activeDay = targetDay;
		}
		const source = slots
			.filter((item) => item.day === targetDay)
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
		editOpen = true;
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

<div class="flex flex-col gap-6">
	<!-- Live WIB clock & active slot summary -->
	<div
		class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground"
	>
		<span>{liveDayLabel}</span>
		<span class="text-border">·</span>
		<span class="whitespace-nowrap tabular-nums">{liveClockString} WIB</span>
		{#if isViewingToday && !isActiveDayWeekend}
			<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">
				Hari Ini
			</Badge>
		{/if}
		{#if activeSlot}
			{@const countdown = getCountdown(activeSlot.endTime)}
			<div
				class="inline-flex items-center gap-2 rounded-full bg-warning-soft px-3 py-1 text-slate-950 dark:bg-warning/20 dark:text-amber-100"
			>
				<span class="size-1.5 shrink-0 rounded-full bg-warning"></span>
				<span class="max-w-44 truncate font-semibold">
					{activeSlot.label}
				</span>
				{#if countdown}
					<span class="opacity-80 tabular-nums">· {countdown}</span>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Toolbar: Day selector + view toggle + admin edit button -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<ToggleGroup.Root
			type="single"
			value={isActiveDayWeekend ? '' : activeDay}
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

		<div class="flex flex-wrap items-center gap-2">
			<fieldset
				class="flex items-center gap-1 rounded-lg bg-muted/60 p-1"
				aria-label="Mode tampilan jam bel"
			>
				{#each VIEW_OPTIONS as option (option.mode)}
					{@const Icon = option.icon}
					{@const active = viewMode === option.mode}
					<button
						type="button"
						onclick={() => (viewMode = option.mode)}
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

			{#if canManage}
				<Button variant="outline" size="sm" onclick={openEditor}>
					<IconPencil data-icon="inline-start" />
					Atur Jam Bel {isActiveDayWeekend ? 'Senin' : activeDayLabel}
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

	{#if loading && slots.length === 0}
		<div class="flex flex-col gap-4">
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
			<Skeleton class="h-24 w-full rounded-3xl" />
		</div>
	{:else if isActiveDayWeekend}
		<WeekendView dayWeekend={activeDayLabel}>
			{#snippet action()}
				<Button
					variant="outline"
					size="sm"
					onclick={() => (activeDay = 'monday')}
				>
					Lihat Jam Bel Senin
				</Button>
			{/snippet}
		</WeekendView>
	{:else if daySlots.length === 0}
		<Empty.Root class="rounded-3xl border-2 border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconClock /></Empty.Media>
				<Empty.Title>Belum ada template jam bel</Empty.Title>
				<Empty.Description>
					Template jam pelajaran, istirahat, dan kegiatan hari {activeDayLabel}
					belum diatur.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else if viewMode === 'timeline'}
		<div class="relative max-w-4xl">
			<div class="mb-6 flex items-center gap-3">
				<h2 class="font-display text-2xl font-semibold text-foreground">
					{activeDayLabel}
				</h2>
				<span class="text-xs font-medium text-muted-foreground tabular-nums">
					{daySlots.length} slot
				</span>
			</div>

			<div class="relative">
				<!-- Vertical Timeline Rail -->
				<div
					class="absolute top-4 bottom-4 left-6 w-1 bg-secondary md:left-8"
					aria-hidden="true"
				></div>

				<div class="space-y-6">
					{#each daySlots as slot, index (slot.id)}
						{@const isActive =
							isViewingToday && isTimeInRange(slot.startTime, slot.endTime)}
						{@const isPassed = isViewingToday && isTimePassed(slot.endTime)}
						{@const countdown = isActive ? getCountdown(slot.endTime) : null}

						<div
							class="timeline-item relative pl-14 md:pl-20"
							style={`--delay: ${80 + index * 40}ms`}
						>
							<!-- Status Node -->
							<div
								class={cn(
									'absolute top-3 left-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-4 transition-colors md:left-4 md:h-10 md:w-10',
									isPassed
										? 'border-emerald-200 bg-emerald-500 text-white dark:border-emerald-900'
										: isActive
											? 'border-amber-200 bg-warning text-slate-950 dark:border-amber-900'
											: 'border-border bg-secondary text-muted-foreground',
								)}
								aria-hidden="true"
							>
								{#if isPassed}
									<IconCheck class="size-4 md:size-5" stroke={3} />
								{:else if isActive}
									<IconClock class="size-4 md:size-5" stroke={2.5} />
								{:else}
									<span
										class="size-2 rounded-full bg-muted-foreground opacity-60"
									></span>
								{/if}
							</div>

							{#if slot.slotType === 'break'}
								<div
									class={cn(
										'elevation-1 rounded-3xl border-2 p-4 transition-colors md:p-5',
										isActive
											? 'border-warning bg-warning-soft dark:bg-warning/15'
											: 'border-border bg-secondary',
										isPassed && 'opacity-55',
									)}
								>
									<div
										class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
									>
										<div class="flex items-center gap-4">
											<div
												class="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
											>
												<IconCoffee class="size-5" />
											</div>
											<div>
												<p
													class="text-xs font-medium text-muted-foreground tabular-nums"
												>
													{formatShortClock(slot.startTime)} –
													{formatShortClock(slot.endTime)} WIB
												</p>
												<h3
													class="font-display text-lg font-semibold text-foreground"
												>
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
												class="flex h-10 shrink-0 items-center gap-2 rounded-full bg-warning px-4 text-xs font-semibold text-slate-950"
											>
												<span class="size-2 rounded-full bg-slate-950"></span>
												Saatnya Istirahat
											</div>
										{/if}
									</div>
								</div>
							{:else if slot.slotType === 'activity'}
								<div
									class={cn(
										'elevation-1 rounded-3xl border-2 p-5 transition-colors md:p-6',
										isActive
											? 'border-brand bg-brand-soft/45 dark:bg-brand/15'
											: 'border-border bg-card',
										isPassed && 'opacity-55',
									)}
								>
									<div
										class="flex flex-col justify-between gap-4 md:flex-row md:items-start"
									>
										<div class="flex-1">
											<p
												class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
											>
												{formatShortClock(slot.startTime)} –
												{formatShortClock(slot.endTime)} WIB
											</p>
											<h3
												class="font-display text-xl font-semibold text-foreground md:text-2xl"
											>
												{slot.label}
											</h3>
											{#if slot.note}
												<p
													class="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"
												>
													<IconSparkles class="size-4 shrink-0" />
													{slot.note}
												</p>
											{/if}
										</div>

										{#if countdown}
											<div
												class="shrink-0 rounded-2xl bg-warning p-3.5 text-slate-950"
											>
												<p class="text-xs font-medium opacity-80">
													Berakhir Dalam
												</p>
												<p class="text-xl font-semibold tabular-nums">
													{countdown}
												</p>
											</div>
										{/if}
									</div>

									<div class="mt-3 flex flex-wrap items-center gap-2">
										<Badge variant="outline">Kegiatan</Badge>
									</div>
								</div>
							{:else}
								<div
									class={cn(
										'elevation-1 rounded-3xl border-2 p-5 transition-colors md:p-6',
										isActive
											? 'border-brand bg-brand-soft/45 dark:bg-brand/15'
											: 'border-border bg-card',
										isPassed && 'opacity-55',
									)}
								>
									<div
										class="flex flex-col justify-between gap-4 md:flex-row md:items-start"
									>
										<div class="flex-1">
											<p
												class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
											>
												{formatShortClock(slot.startTime)} –
												{formatShortClock(slot.endTime)} WIB
											</p>
											<h3
												class="font-display text-xl font-semibold text-foreground md:text-2xl"
											>
												{slot.label}
											</h3>
											{#if slot.note}
												<p class="mt-1 text-sm text-muted-foreground">
													{slot.note}
												</p>
											{/if}
										</div>

										{#if countdown}
											<div
												class="shrink-0 rounded-2xl bg-warning p-3.5 text-slate-950"
											>
												<p class="text-xs font-medium opacity-80">
													Berakhir Dalam
												</p>
												<p class="text-xl font-semibold tabular-nums">
													{countdown}
												</p>
											</div>
										{/if}
									</div>

									<div class="mt-3 flex flex-wrap items-center gap-2">
										{#if slot.periodNumber !== null}
											<span
												class="rounded-full border-2 border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums"
											>
												Jam {slot.periodNumber}
											</span>
										{/if}
										<Badge variant="secondary">Pelajaran</Badge>
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{:else}
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-28">Waktu</Table.Head>
					<Table.Head class="w-28">Tipe</Table.Head>
					<Table.Head class="w-20 text-center">Jam Ke</Table.Head>
					<Table.Head>Label</Table.Head>
					<Table.Head>Catatan</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each daySlots as slot (slot.id)}
					<Table.Row>
						<Table.Cell class="font-semibold text-brand-ink tabular-nums">
							{formatShortClock(slot.startTime)}–{formatShortClock(
								slot.endTime,
							)}
						</Table.Cell>
						<Table.Cell>
							<Badge variant={SLOT_TYPE_META[slot.slotType].variant}>
								{SLOT_TYPE_META[slot.slotType].label}
							</Badge>
						</Table.Cell>
						<Table.Cell class="text-center font-semibold tabular-nums">
							{slot.periodNumber ?? '—'}
						</Table.Cell>
						<Table.Cell class="font-semibold text-foreground">
							{slot.label}
						</Table.Cell>
						<Table.Cell class="text-sm text-muted-foreground">
							{slot.note ?? '—'}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>
				Atur Jam Bel
				{DAYS.find((d) => d.key === editorDay)?.label ?? activeDayLabel}
			</Dialog.Title>
			<Dialog.Description>
				Mengganti seluruh slot waktu hari
				{DAYS.find((d) => d.key === editorDay)?.label ?? activeDayLabel} (format
				24 jam HH:mm WIB).
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveSlots}>
			{#if draftSlots.length === 0}
				<p
					class="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground"
				>
					Belum ada slot. Klik "Tambah" untuk mulai menyusun.
				</p>
			{:else}
				<div class="divide-y divide-dashed divide-border">
					{#each draftSlots as row, index (row.key)}
						<div class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
							<div class="grid gap-2 sm:grid-cols-[130px_80px_1fr_1fr_1fr]">
								<Field.Field>
									<Field.FieldLabel for={`slot-type-${row.key}`}>
										Tipe
									</Field.FieldLabel>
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
										<Select.Trigger id={`slot-type-${row.key}`}>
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
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-period-${row.key}`}>
										Jam Ke
									</Field.FieldLabel>
									<Input
										id={`slot-period-${row.key}`}
										type="number"
										min="0"
										disabled={row.slotType !== 'lesson'}
										bind:value={row.periodNumber}
										placeholder="—"
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-label-${row.key}`}>
										Label
									</Field.FieldLabel>
									<Input
										id={`slot-label-${row.key}`}
										required
										bind:value={row.label}
										placeholder="Jam 1"
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-start-${row.key}`}>
										Mulai
									</Field.FieldLabel>
									<TimePicker
										id={`slot-start-${row.key}`}
										bind:value={row.startTime}
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-end-${row.key}`}>
										Selesai
									</Field.FieldLabel>
									<TimePicker
										id={`slot-end-${row.key}`}
										bind:value={row.endTime}
									/>
								</Field.Field>
							</div>

							<div class="flex flex-wrap items-end gap-2">
								<Field.Field class="min-w-44 flex-1">
									<Field.FieldLabel for={`slot-note-${row.key}`}>
										Catatan (opsional)
									</Field.FieldLabel>
									<Input
										id={`slot-note-${row.key}`}
										bind:value={row.note}
										placeholder="Upacara / istirahat siang"
									/>
								</Field.Field>

								<div class="flex items-center gap-1">
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="outline"
													size="icon-sm"
													aria-label="Naikkan slot"
													disabled={index === 0}
													onclick={() => moveRow(index, -1)}
												>
													<IconArrowUp />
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
													variant="outline"
													size="icon-sm"
													aria-label="Turunkan slot"
													disabled={index === draftSlots.length - 1}
													onclick={() => moveRow(index, 1)}
												>
													<IconArrowDown />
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
													size="icon-sm"
													aria-label="Hapus slot"
													onclick={() => removeRow(index)}
												>
													<IconTrash />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Hapus</Tooltip.Content>
									</Tooltip.Root>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}

			<Button
				type="button"
				variant="outline"
				size="sm"
				class="w-fit"
				onclick={addRow}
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
					{:else}
						<IconDeviceFloppy data-icon="inline-start" />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<style>
	@keyframes timeline-enter {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.timeline-item {
		animation: timeline-enter 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--delay, 80ms);
	}
</style>
