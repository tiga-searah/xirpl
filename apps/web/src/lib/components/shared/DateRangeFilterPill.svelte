<script lang="ts">
	import { type DateValue, parseDate } from '@internationalized/date';
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { type DateRange, RangeCalendar } from 'bits-ui';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils/cn.js';

	const PRESETS = [
		{ id: 'all', label: 'Semua tanggal' },
		{ id: '7d', label: '7 hari terakhir' },
		{ id: '30d', label: '30 hari terakhir' },
		{ id: 'this_month', label: 'Bulan ini' },
		{ id: 'last_month', label: 'Bulan lalu' },
	] as const;

	const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
	});

	function formatWibDate(ms: number) {
		return new Date(ms + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
	}

	function resolvePresetRange(presetId: string): { from: string; to: string } {
		const nowMs = Date.now();
		const today = formatWibDate(nowMs);
		if (presetId === '7d') {
			return { from: formatWibDate(nowMs - 6 * 86_400_000), to: today };
		}
		if (presetId === '30d') {
			return { from: formatWibDate(nowMs - 29 * 86_400_000), to: today };
		}
		if (presetId === 'this_month') {
			return { from: `${today.slice(0, 7)}-01`, to: today };
		}
		if (presetId === 'last_month') {
			const [year, month] = today.slice(0, 7).split('-').map(Number);
			const prevYear = month === 1 ? year - 1 : year;
			const prevMonth = month === 1 ? 12 : month - 1;
			const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
			const ym = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
			return {
				from: `${ym}-01`,
				to: `${ym}-${String(lastDay).padStart(2, '0')}`,
			};
		}
		return { from: '', to: '' };
	}

	function safeParseDate(iso: string): DateValue | undefined {
		if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
		try {
			return parseDate(iso);
		} catch {
			return undefined;
		}
	}

	function formatShortIso(iso: string): string {
		const parsed = new Date(`${iso}T12:00:00+07:00`);
		return Number.isNaN(parsed.getTime())
			? iso
			: shortDateFormatter.format(parsed);
	}

	let {
		label = 'Tanggal',
		preset = $bindable('all'),
		from = $bindable(''),
		to = $bindable(''),
		onRangeChange,
		class: className,
	}: {
		label?: string;
		preset?: string;
		from?: string;
		to?: string;
		onRangeChange?: (next: {
			preset: string;
			from: string;
			to: string;
		}) => void;
		class?: string;
	} = $props();

	let open = $state(false);
	let calendarRange = $state<DateRange>({
		start: undefined,
		end: undefined,
	});

	$effect(() => {
		calendarRange = {
			start: safeParseDate(from),
			end: safeParseDate(to),
		};
	});

	let isActive = $derived(preset !== 'all' || Boolean(from || to));
	let displayLabel = $derived.by(() => {
		if (!isActive) return label;
		const matched = PRESETS.find((p) => p.id === preset);
		if (matched && preset !== 'all') return matched.label;
		if (from && to) return `${formatShortIso(from)} – ${formatShortIso(to)}`;
		if (from) return `Mulai ${formatShortIso(from)}`;
		if (to) return `Hingga ${formatShortIso(to)}`;
		return label;
	});

	function pickPreset(presetId: string) {
		preset = presetId;
		const resolved = resolvePresetRange(presetId);
		from = resolved.from;
		to = resolved.to;
		onRangeChange?.({ preset: presetId, from: resolved.from, to: resolved.to });
		open = false;
	}

	function handleRangeChange(next: DateRange) {
		calendarRange = next;
		const nextFrom = next.start ? next.start.toString() : '';
		const nextTo = next.end ? next.end.toString() : '';
		if (nextFrom && nextTo) {
			preset = 'custom';
			from = nextFrom;
			to = nextTo;
			onRangeChange?.({ preset: 'custom', from: nextFrom, to: nextTo });
			open = false;
		} else if (!nextFrom && !nextTo) {
			preset = 'all';
			from = '';
			to = '';
			onRangeChange?.({ preset: 'all', from: '', to: '' });
		}
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<button
				{...props}
				type="button"
				class={cn(
					'inline-flex h-9.5 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					isActive
						? 'border-brand/55 bg-brand-soft/45 text-brand-ink hover:bg-brand-soft/65'
						: 'border-border bg-card text-foreground hover:bg-muted/60',
					className,
				)}
			>
				<span>{displayLabel}</span>
				<IconChevronDown class="size-4 shrink-0 opacity-75" stroke={2.25} />
			</button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		class="w-[min(calc(100vw-2rem),308px)] overflow-hidden rounded-2xl p-0 sm:w-auto"
	>
		<div class="flex flex-col sm:flex-row">
			<div
				class="flex flex-nowrap gap-1 overflow-x-auto border-b border-border p-2 sm:w-44 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0"
			>
				{#each PRESETS as item (item.id)}
					{const selected = $derived(preset === item.id)}
					<button
						type="button"
						onclick={() => pickPreset(item.id)}
						class={cn(
							'cursor-pointer rounded-lg px-2.5 py-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors sm:py-2 sm:text-sm',
							selected
								? 'bg-brand-soft/50 text-brand-ink font-semibold'
								: 'text-foreground hover:bg-muted/60',
						)}
					>
						{item.label}
					</button>
				{/each}
			</div>

			<RangeCalendar.Root
				locale="id-ID"
				weekdayFormat="short"
				fixedWeeks
				value={calendarRange}
				onValueChange={handleRangeChange}
				class="p-3 select-none"
			>
				{#snippet children({ months, weekdays })}
					<RangeCalendar.Header
						class="mb-2 flex items-center justify-between gap-2"
					>
						<RangeCalendar.PrevButton
							class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
						>
							<IconChevronLeft class="size-4" stroke={2} />
						</RangeCalendar.PrevButton>
						<RangeCalendar.Heading
							class="text-sm font-semibold text-foreground"
						/>
						<RangeCalendar.NextButton
							class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
						>
							<IconChevronRight class="size-4" stroke={2} />
						</RangeCalendar.NextButton>
					</RangeCalendar.Header>

					{#each months as month (month.value.toString())}
						<RangeCalendar.Grid class="w-full border-collapse">
							<RangeCalendar.GridHead>
								<RangeCalendar.GridRow class="grid grid-cols-7">
									{#each weekdays as day (day)}
										<RangeCalendar.HeadCell
											class="text-muted-foreground pb-1.5 text-center text-[11px] font-medium"
										>
											{day.slice(0, 2)}
										</RangeCalendar.HeadCell>
									{/each}
								</RangeCalendar.GridRow>
							</RangeCalendar.GridHead>
							<RangeCalendar.GridBody class="grid gap-y-0.5">
								{#each month.weeks as weekDates (weekDates[0].toString())}
									<RangeCalendar.GridRow class="grid grid-cols-7">
										{#each weekDates as date (date.toString())}
											<RangeCalendar.Cell
												{date}
												month={month.value}
												class="relative p-0 text-center"
											>
												<RangeCalendar.Day
													class={cn(
														'inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-xs font-medium text-foreground transition-colors hover:bg-muted/80',
														'data-[outside-month]:text-muted-foreground/40 data-[outside-month]:pointer-events-none',
														'data-[today]:font-bold data-[today]:underline data-[today]:underline-offset-4',
														'data-[selected]:bg-brand-soft/65 data-[selected]:text-brand-ink data-[selected]:rounded-none',
														'data-[selection-start]:bg-brand data-[selection-start]:text-brand-fg data-[selection-start]:rounded-l-lg data-[selection-start]:hover:bg-brand',
														'data-[selection-end]:bg-brand data-[selection-end]:text-brand-fg data-[selection-end]:rounded-r-lg data-[selection-end]:hover:bg-brand',
													)}
												/>
											</RangeCalendar.Cell>
										{/each}
									</RangeCalendar.GridRow>
								{/each}
							</RangeCalendar.GridBody>
						</RangeCalendar.Grid>
					{/each}
				{/snippet}
			</RangeCalendar.Root>
		</div>
	</Popover.Content>
</Popover.Root>
