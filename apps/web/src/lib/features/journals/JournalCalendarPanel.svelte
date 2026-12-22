<script lang="ts">
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { fetchWithRefresh } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		formatIndonesianMonth,
		getHeatmapLevel,
		getMonthCalendarCells,
		getMonthRange,
		parseYearMonth,
		shiftMonth,
		toWibDateString,
		WEEKDAY_INITIALS,
		WEEKDAY_NAMES,
	} from './journal-dates.js';
	import type { UserJournalSummary } from './types.js';

	const HEAT_CLASSES = [
		'border-border bg-muted/40 text-muted-foreground',
		'border-success/30 bg-success/20 text-foreground',
		'border-success/50 bg-success/40 text-foreground',
		'border-success/75 bg-success/70 text-foreground',
		'border-success-ledge bg-success text-success-fg',
	] as const;

	let {
		selectedDate,
		refreshKey = 0,
		onSelectDate,
	}: {
		selectedDate: string;
		refreshKey?: number;
		onSelectDate: (date: string) => void;
	} = $props();

	const todayWib = toWibDateString();
	let activeYear = $state(parseYearMonth(toWibDateString()).year);
	let activeMonth = $state(parseYearMonth(toWibDateString()).month);
	let summary = $state.raw<UserJournalSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	$effect(() => {
		const parsed = parseYearMonth(selectedDate);
		activeYear = parsed.year;
		activeMonth = parsed.month;
	});

	let calendar = $derived(getMonthCalendarCells(activeYear, activeMonth));
	let monthTitle = $derived(formatIndonesianMonth(activeYear, activeMonth));
	let renderedDays = $derived.by(() => {
		const map = new Map<string, number>();
		for (const day of summary?.days ?? []) {
			map.set(day.date, day.totalPoints);
		}
		return calendar.days.map((cell) => {
			const score = map.get(cell.date) ?? 0;
			return {
				...cell,
				score,
				isFuture: cell.date > todayWib,
				level: getHeatmapLevel(score),
				isSelected: cell.date === selectedDate,
			};
		});
	});

	async function load(year: number, month: number) {
		loading = true;
		error = null;
		const params = new URLSearchParams(getMonthRange(year, month));
		try {
			const response = await fetchWithRefresh(
				`/api/users/me/journals/summary?${params.toString()}`,
			);
			const body = await response.json().catch(() => null);
			summary = unwrapApi({
				data: response.ok ? body : null,
				error: response.ok ? null : { status: response.status, value: body },
				status: response.status,
			}).data as UserJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Kalender belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function stepMonth(delta: number) {
		const next = shiftMonth(activeYear, activeMonth, delta);
		activeYear = next.year;
		activeMonth = next.month;
	}

	$effect(() => {
		void refreshKey;
		void load(activeYear, activeMonth);
	});
</script>

<div class="flex flex-col gap-5 lg:sticky lg:top-20">
	<Card.Root>
		<Card.Header class="flex flex-row items-center justify-between gap-2 pb-3">
			<Card.Title class="font-display text-lg font-bold">
				{monthTitle}
			</Card.Title>
			<div class="flex items-center gap-1">
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon-xs"
								aria-label="Bulan sebelumnya"
								onclick={() => stepMonth(-1)}
							>
								<IconChevronLeft stroke={2.25} />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Bulan sebelumnya</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon-xs"
								aria-label="Bulan berikutnya"
								onclick={() => stepMonth(1)}
							>
								<IconChevronRight stroke={2.25} />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Bulan berikutnya</Tooltip.Content>
				</Tooltip.Root>
			</div>
		</Card.Header>

		<Card.Content class="flex flex-col gap-3">
			<div class="grid grid-cols-7 gap-1.5">
				{#each WEEKDAY_INITIALS as letter, idx (idx)}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<span
									{...props}
									class="text-muted-foreground text-center text-xs font-semibold"
								>
									{letter}
								</span>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>{WEEKDAY_NAMES[idx]}</Tooltip.Content>
					</Tooltip.Root>
				{/each}
			</div>

			{#if loading}
				<div class="grid grid-cols-7 gap-1.5">
					{#each Array.from({ length: 35 }, (_, i) => i) as i (i)}
						<Skeleton class="aspect-square rounded-lg" />
					{/each}
				</div>
			{:else if error}
				<div class="flex flex-col items-center gap-2 py-6 text-center">
					<p class="text-muted-foreground text-xs">{error}</p>
					<Button
						variant="outline"
						size="xs"
						onclick={() => void load(activeYear, activeMonth)}
					>
						Coba lagi
					</Button>
				</div>
			{:else}
				<div class="grid grid-cols-7 gap-1.5">
					{#each Array.from(
						{ length: calendar.leadingBlanks },
						(_, i) => i,
					) as i (`blank-${i}`)}
						<span aria-hidden="true"></span>
					{/each}

					{#each renderedDays as cell (cell.date)}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										disabled={cell.isFuture}
										aria-label={`${cell.date}: ${cell.score} poin`}
										aria-pressed={cell.isSelected}
										onclick={() => onSelectDate(cell.date)}
										class={cn(
											'flex aspect-square items-center justify-center rounded-lg border-2 text-xs font-bold tabular-nums transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-35',
											HEAT_CLASSES[cell.level],
											cell.isSelected &&
												'ring-2 ring-brand ring-offset-2 ring-offset-card',
											!cell.isFuture && 'hover:scale-105',
										)}
									>
										{cell.day}
									</button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>
								{cell.isFuture
									? 'Belum tiba'
									: `${cell.date} · ${cell.score} poin`}
							</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</div>

				<div
					class="flex items-center justify-end gap-1 pt-1 text-[11px] font-medium text-muted-foreground"
				>
					<span>Kurang</span>
					{#each HEAT_CLASSES as swatch, idx (idx)}
						<span class={cn('size-3.5 rounded-sm border', swatch)}></span>
					{/each}
					<span>Penuh</span>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header class="pb-2">
			<Card.Title class="font-display text-base font-bold">
				Statistik {monthTitle}
			</Card.Title>
		</Card.Header>
		<Card.Content>
			{#if loading}
				<div class="grid grid-cols-2 gap-2.5">
					{#each [0, 1, 2, 3] as i (i)}
						<Skeleton class="h-16 rounded-xl" />
					{/each}
				</div>
			{:else if summary}
				<div class="grid grid-cols-2 gap-2.5">
					<div class="border-border rounded-xl border-2 px-3 py-2.5">
						<p class="text-muted-foreground text-xs font-medium">Rata-rata</p>
						<p
							class="font-display text-xl font-bold text-foreground tabular-nums"
						>
							{summary.averageScore}
						</p>
					</div>
					<div class="border-border rounded-xl border-2 px-3 py-2.5">
						<p class="text-muted-foreground text-xs font-medium">
							Hari sempurna
						</p>
						<p
							class="font-display text-xl font-bold text-success-ink tabular-nums"
						>
							{summary.perfectDays}
						</p>
					</div>
					<div class="border-border rounded-xl border-2 px-3 py-2.5">
						<p class="text-muted-foreground text-xs font-medium">Terlambat</p>
						<p
							class="font-display text-xl font-bold text-warning-ink tabular-nums"
						>
							{summary.lateCount}
						</p>
					</div>
					<div class="border-border rounded-xl border-2 px-3 py-2.5">
						<p class="text-muted-foreground text-xs font-medium">Streak maks</p>
						<p
							class="font-display text-xl font-bold text-foreground tabular-nums"
						>
							{summary.maxStreak}
						</p>
					</div>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
