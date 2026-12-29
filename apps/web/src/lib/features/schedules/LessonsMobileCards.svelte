<script lang="ts">
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { formatShortClock } from '#lib/features/home/schedule-clock.js';
	import { cn } from '#lib/utils/cn.js';
	import { getSubjectBorderStyle, getSubjectColor } from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson } from './types.js';

	interface DayGroup {
		key: DayOfWeek;
		label: string;
		items: ScheduleLesson[];
	}

	let {
		lessonsByDay,
		liveDayKey,
		colorOverrides,
		isTimeInRange,
	}: {
		lessonsByDay: DayGroup[];
		liveDayKey: DayOfWeek;
		colorOverrides: Record<string, string>;
		isTimeInRange: (
			start: string | null | undefined,
			end: string | null | undefined,
		) => boolean;
	} = $props();
</script>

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
				<span class="text-xs font-medium text-muted-foreground tabular-nums">
					{day.items.length} mapel
				</span>
			</div>

			{#if day.items.length === 0}
				<p class="py-4 text-center text-xs font-medium text-muted-foreground">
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
							<span class="text-sm leading-tight font-semibold text-foreground">
								{lesson.subject}
							</span>
							<span class="truncate text-xs font-medium text-muted-foreground">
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
