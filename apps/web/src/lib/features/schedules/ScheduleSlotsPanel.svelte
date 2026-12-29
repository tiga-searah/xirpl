<script lang="ts">
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSchool from '@tabler/icons-svelte-runes/icons/school';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		getIndonesianDayLabel,
		getWibDayKey,
		parseTimeMinutes,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import SlotEditorDialog from './SlotEditorDialog.svelte';
	import SlotTimelineItem from './SlotTimelineItem.svelte';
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
</script>

<div class="mx-auto flex w-full max-w-4xl flex-col gap-6">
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
			<Button variant="outline" onclick={() => (editOpen = true)}>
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
				<div
					class="absolute top-4 bottom-4 left-5 w-1 bg-secondary sm:left-6 md:left-8"
					aria-hidden="true"
				></div>

				<div class="space-y-8">
					{#each daySlots as slot, index (slot.id)}
						{const isActive = $derived(
							isTimeInRange(slot.startTime, slot.endTime),
						)}
						<SlotTimelineItem
							{slot}
							{index}
							{isActive}
							isPassed={isTimePassed(slot.endTime)}
							countdown={isActive ? getCountdown(slot.endTime) : null}
							matchedLesson={slot.slotType === 'lesson'
								? findLessonForSlot(liveDayKey, slot.periodNumber)
								: null}
						/>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>

<SlotEditorDialog
	bind:open={editOpen}
	bind:editorDay
	{slots}
	{lessons}
	onSaved={() => void load()}
/>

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
</style>
