<script lang="ts">
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { getSubjectCellStyle, getSubjectColor } from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson } from './types.js';

	interface TimetableCell {
		period: number;
		span: number;
		lesson: ScheduleLesson | null;
	}

	interface DayGroup {
		key: DayOfWeek;
		label: string;
		items: ScheduleLesson[];
	}

	let {
		lessonsByDay,
		periodNumbers,
		maxPeriod,
		liveDayKey,
		colorOverrides,
		isTimeInRange,
	}: {
		lessonsByDay: DayGroup[];
		periodNumbers: number[];
		maxPeriod: number;
		liveDayKey: DayOfWeek;
		colorOverrides: Record<string, string>;
		isTimeInRange: (
			start: string | null | undefined,
			end: string | null | undefined,
		) => boolean;
	} = $props();

	function buildTimetableCells(dayItems: ScheduleLesson[]): TimetableCell[] {
		const starts = new Map<number, ScheduleLesson>();
		for (const lesson of dayItems) {
			if (lesson.endPeriod < 1) continue;
			const from = Math.max(1, lesson.startPeriod);
			if (from > maxPeriod) continue;
			if (!starts.has(from)) starts.set(from, lesson);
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
</script>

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
									? 'bg-brand-soft/80 text-foreground dark:bg-brand/30 dark:text-foreground'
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
									getSubjectColor(lesson.subject, colorOverrides, lesson.color),
								)}
								{const isSlotActive = $derived(
									isTodayRow && isTimeInRange(lesson.startTime, lesson.endTime),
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
