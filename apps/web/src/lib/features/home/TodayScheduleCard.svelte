<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		formatShortClock,
		getIndonesianDayLabel,
		getLessonProgress,
		getWibClockMinutes,
		getWibDayKey,
		parseTimeMinutes,
	} from './schedule-clock.js';
	import type { LessonScheduleItem } from './types.js';

	const dayKey = getWibDayKey();
	const dayLabel = getIndonesianDayLabel(dayKey);

	let items = $state.raw<LessonScheduleItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let nowMinutes = $state(getWibClockMinutes());

	let renderedLessons = $derived(
		items.map((item) => {
			const startMin = parseTimeMinutes(item.startTime);
			const endMin = parseTimeMinutes(item.endTime);
			const active =
				startMin !== null &&
				endMin !== null &&
				nowMinutes >= startMin &&
				nowMinutes <= endMin;
			const done = endMin !== null && nowMinutes > endMin;
			const progress = active
				? getLessonProgress(item.startTime, item.endTime, nowMinutes)
				: 0;
			return { item, active, done, progress };
		}),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.schedules.lessons.get({
				query: { day: dayKey },
			});
			items = unwrapApi(response).data as LessonScheduleItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Jadwal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
		const timer = setInterval(() => {
			nowMinutes = getWibClockMinutes();
		}, 30_000);
		return () => clearInterval(timer);
	});
</script>

<section id="today-schedule" class="scroll-mt-20">
	<SectionHeader
		title="Jadwal Hari Ini"
		desc={loading ? dayLabel : `${dayLabel} · ${items.length} mata pelajaran`}
		href="/schedules"
	/>

	{#if loading}
		<div class="flex flex-col gap-3">
			{#each [0, 1, 2] as i (i)}
				<Skeleton class="h-18 w-full rounded-2xl" />
			{/each}
		</div>
	{:else if error}
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
			<Empty.Header>
				<Empty.Title>Jadwal belum bisa dimuat</Empty.Title>
				<Empty.Description>{error}</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" onclick={() => void load()}>Coba lagi</Button>
			</Empty.Content>
		</Empty.Root>
	{:else if items.length === 0}
		<Empty.Root
			class="border-border bg-card rounded-3xl border-2 border-dashed p-8"
		>
			<Empty.Header>
				<XiRplMascot pose="sleep" size={180} class="h-auto w-full max-w-45" />
				<Empty.Title>Tidak ada jadwal hari ini</Empty.Title>
				<Empty.Description>
					RPL tidur udah weekend, besok ngoding lagi
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<ol class="flex flex-col gap-3">
			{#each renderedLessons as entry (entry.item.id)}
				<li
					class={cn(
						'flex flex-col gap-3 rounded-2xl border-2 border-l-8 p-4 transition-colors sm:p-5',
						entry.active
							? 'elevation-1 border-brand border-l-brand bg-brand-soft/40 [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
							: entry.done
								? 'border-border bg-card/60 opacity-60'
								: 'elevation-1 border-border bg-card',
					)}
				>
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div class="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
							<div
								class="flex w-16 shrink-0 flex-col text-sm font-semibold tabular-nums"
							>
								<span
									class={cn(
										entry.active ? 'text-brand-ink' : 'text-foreground',
									)}
								>
									{formatShortClock(entry.item.startTime)}
								</span>
								<span class="text-muted-foreground text-xs font-medium">
									{formatShortClock(entry.item.endTime)}
								</span>
							</div>

							<div class="flex min-w-0 flex-1 flex-col">
								<span
									class="truncate text-base font-semibold text-foreground sm:text-lg"
								>
									{entry.item.subject}
								</span>
								{#if entry.item.teacherName}
									<span
										class="text-muted-foreground truncate text-xs font-medium sm:text-sm"
									>
										{entry.item.teacherName}
									</span>
								{/if}
							</div>
						</div>

						<div
							class="flex shrink-0 flex-wrap items-center gap-2 sm:self-center"
						>
							{#if entry.item.room}
								<span
									class="bg-secondary text-secondary-foreground border-border flex shrink-0 items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-medium"
								>
									<IconMapPin class="size-4" />
									{entry.item.room}
								</span>
							{/if}
							{#if entry.active}
								<Badge variant="default" class="shrink-0">
									<IconClock stroke={2.25} />
									Sekarang
								</Badge>
							{:else if entry.done}
								<span
									class="bg-success-soft border-success text-success-ink flex size-7 shrink-0 items-center justify-center rounded-full border-2"
								>
									<IconCheck class="size-4" stroke={3} />
									<span class="sr-only">Sudah selesai</span>
								</span>
							{/if}
						</div>
					</div>

					{#if entry.active}
						<span
							class="bg-secondary border-border mt-0.5 h-2.5 w-full overflow-hidden rounded-full border-2 sm:h-3"
						>
							<span
								class="block h-full w-full origin-left rounded-full bg-[#ffc93c] transition-transform duration-500"
								style="transform: scaleX({entry.progress / 100})"
							></span>
						</span>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}

	<a
		href="/schedules"
		class="elevation-2 border-brand/40 bg-card text-brand-ink mt-5 inline-flex h-11 items-center rounded-2xl px-5 text-sm font-medium"
	>
		Lihat jadwal lengkap →
	</a>
</section>
