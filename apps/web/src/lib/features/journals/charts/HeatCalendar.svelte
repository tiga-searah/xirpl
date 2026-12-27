<script lang="ts">
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		formatIndonesianMonth,
		formatJournalDateHeading,
		getHeatmapLevel,
		getMonthCalendarCells,
		parseYearMonth,
		toWibDateString,
		WEEKDAY_INITIALS,
		WEEKDAY_NAMES,
	} from '../journal-dates.js';
	import type { JournalDaySummary } from '../types.js';

	let {
		days,
		selectedDate,
		onSelect,
	}: {
		days: JournalDaySummary[];
		selectedDate: string | null;
		onSelect: (date: string) => void;
	} = $props();

	const HEAT_STYLES = [
		'bg-secondary/70 text-muted-foreground dark:bg-secondary/40',
		'bg-success/20 text-foreground dark:bg-success/20',
		'bg-success/45 text-foreground dark:bg-success/40',
		'bg-success/70 text-success-fg dark:bg-success/65 dark:text-success-fg',
		'bg-success text-success-fg',
	] as const;

	const HEAT_TITLES = [
		'Skor 0 (kosong)',
		'Skor 1–25',
		'Skor 26–55',
		'Skor 56–84',
		'Skor 85–100',
	] as const;

	const today = toWibDateString();

	let dayMap = $derived(new Map(days.map((d) => [d.date, d])));

	let months = $derived.by(() => {
		const seen = new Set<string>();
		const list: { key: string; year: number; month: number }[] = [];
		const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
		for (const d of sorted) {
			const { year, month } = parseYearMonth(d.date);
			const key = `${year}-${month}`;
			if (seen.has(key)) continue;
			seen.add(key);
			list.push({ key, year, month });
		}
		return list;
	});
</script>

{#if days.length === 0}
	<p
		class="flex h-36 items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Belum ada data kalender jurnal
	</p>
{:else}
	<div class="space-y-4">
		{#each months as m (m.key)}
			{const grid = $derived(getMonthCalendarCells(m.year, m.month))}
			<div>
				{#if months.length > 1}
					<p class="text-muted-foreground mb-2 text-xs font-semibold">
						{formatIndonesianMonth(m.year, m.month)}
					</p>
				{/if}

				<div class="mb-2 grid grid-cols-7 gap-1.5">
					{#each WEEKDAY_NAMES as name, i (name)}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<abbr
										{...props}
										class="text-muted-foreground text-center text-xs font-medium no-underline"
									>
										{WEEKDAY_INITIALS[i]}
									</abbr>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>{name}</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</div>

				<div class="grid grid-cols-7 gap-1.5">
					{#each Array.from(
						{ length: grid.leadingBlanks },
						(_, i) => i,
					) as blank (`blank-${m.key}-${blank}`)}
						<span></span>
					{/each}

					{#each grid.days as cell (cell.date)}
						{const entry = $derived(dayMap.get(cell.date))}
						{const isToday = $derived(cell.date === today)}
						{const isSelected = $derived(selectedDate === cell.date)}
						{const isFuture = $derived(cell.date > today)}
						{const disabled = $derived(isFuture || !entry)}
						{const level = $derived(
							entry ? getHeatmapLevel(entry.totalPoints) : 0,
						)}
						{#if entry}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<button
											{...props}
											type="button"
											{disabled}
											onclick={() => onSelect(cell.date)}
											aria-label={`${formatJournalDateHeading(cell.date)}, skor ${entry.totalPoints}`}
											aria-pressed={isSelected}
											class={cn(
												'flex aspect-square items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-all',
												disabled
													? 'text-muted-foreground/35 cursor-not-allowed'
													: cn(
															'cursor-pointer hover:brightness-95 dark:hover:brightness-110',
															HEAT_STYLES[level],
														),
												isToday &&
													!isSelected &&
													'ring-streak ring-offset-background ring-2 ring-offset-2',
												isSelected &&
													'ring-brand ring-offset-background ring-2 ring-offset-2',
											)}
										>
											{cell.day}
										</button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>
									{formatJournalDateHeading(cell.date)} · {entry.totalPoints}
									poin
								</Tooltip.Content>
							</Tooltip.Root>
						{:else}
							<button
								type="button"
								{disabled}
								onclick={() => onSelect(cell.date)}
								aria-label={`${formatJournalDateHeading(cell.date)}, tidak ada data`}
								aria-pressed={isSelected}
								class={cn(
									'flex aspect-square items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-all',
									'text-muted-foreground/35 cursor-not-allowed',
									isToday &&
										!isSelected &&
										'ring-streak ring-offset-background ring-2 ring-offset-2',
									isSelected &&
										'ring-brand ring-offset-background ring-2 ring-offset-2',
								)}
							>
								{cell.day}
							</button>
						{/if}
					{/each}
				</div>
			</div>
		{/each}

		<div
			class="text-muted-foreground flex items-center justify-end gap-1.5 pt-1 text-xs"
		>
			<span>Sedikit</span>
			{#each HEAT_STYLES as styleClass, i (i)}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<span
								{...props}
								class={cn('size-3 rounded-sm', styleClass)}
							></span>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{HEAT_TITLES[i]}</Tooltip.Content>
				</Tooltip.Root>
			{/each}
			<span>Banyak</span>
		</div>
	</div>
{/if}
