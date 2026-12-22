<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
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
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
			<Empty.Header>
				<Empty.Media variant="icon">
					<IconClock stroke={2} />
				</Empty.Media>
				<Empty.Title>Tidak ada pelajaran hari ini</Empty.Title>
				<Empty.Description>
					Jadwal {dayLabel} kosong atau hari libur sekolah.
				</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" href="/schedules">
					Buka jadwal mingguan
				</Button>
			</Empty.Content>
		</Empty.Root>
	{:else}
		<ol class="flex flex-col gap-3">
			{#each renderedLessons as entry (entry.item.id)}
				<li
					class={cn(
						'flex flex-col gap-3 rounded-2xl border-2 border-l-8 px-4 py-3.5 transition-colors sm:px-5',
						entry.active
							? 'elevation-1 border-brand border-l-brand bg-brand-soft [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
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
									class="truncate text-base font-bold text-foreground sm:text-lg"
								>
									{entry.item.subject}
								</span>
								<div
									class="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-medium sm:text-sm"
								>
									{#if entry.item.teacherName}
										<span class="truncate">{entry.item.teacherName}</span>
									{/if}
									{#if entry.item.room}
										<span class="inline-flex items-center gap-1">
											<IconMapPin class="size-3.5 shrink-0" stroke={2} />
											{entry.item.room}
										</span>
									{/if}
								</div>
							</div>
						</div>

						{#if entry.active}
							<Badge variant="default" class="shrink-0">Berlangsung</Badge>
						{:else if entry.done}
							<Badge variant="success" class="shrink-0">
								<IconCheck stroke={2.5} />
								Selesai
							</Badge>
						{:else}
							<Badge variant="outline" class="shrink-0">
								Jam {entry.item.startPeriod}{entry.item.endPeriod >
								entry.item.startPeriod
									? `–${entry.item.endPeriod}`
									: ''}
							</Badge>
						{/if}
					</div>

					{#if entry.active}
						<Progress value={entry.progress} max={100} class="h-2.5" />
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</section>
