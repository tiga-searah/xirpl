<script lang="ts">
	import {
		DateFormatter,
		type DateValue,
		getLocalTimeZone,
		parseDate,
	} from '@internationalized/date';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { type DateRange, RangeCalendar } from 'bits-ui';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils/cn.js';

	const df = new DateFormatter('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	function safeParseDate(iso: string): DateValue | undefined {
		if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
		try {
			return parseDate(iso);
		} catch {
			return undefined;
		}
	}

	let {
		startDate = $bindable(''),
		endDate = $bindable(''),
		id,
		placeholder = 'Pilih tanggal',
		disabled = false,
		clearable = false,
		class: className,
		onRangeChange,
	}: {
		startDate?: string;
		endDate?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		clearable?: boolean;
		class?: string;
		onRangeChange?: (next: { startDate: string; endDate: string }) => void;
	} = $props();

	let open = $state(false);
	let calendarRange = $state<DateRange>({
		start: undefined,
		end: undefined,
	});

	$effect(() => {
		calendarRange = {
			start: safeParseDate(startDate),
			end: safeParseDate(endDate),
		};
	});

	let parsedStart = $derived(safeParseDate(startDate));
	let parsedEnd = $derived(safeParseDate(endDate));
	let hasValue = $derived(Boolean(parsedStart));

	let label = $derived.by(() => {
		if (parsedStart && parsedEnd && endDate !== startDate) {
			return `${df.format(parsedStart.toDate(getLocalTimeZone()))} – ${df.format(parsedEnd.toDate(getLocalTimeZone()))}`;
		}
		if (parsedStart) {
			return df.format(parsedStart.toDate(getLocalTimeZone()));
		}
		return placeholder;
	});

	function handleRangeChange(next: DateRange) {
		calendarRange = next;
		const nextStart = next.start ? next.start.toString() : '';
		const nextEnd = next.end ? next.end.toString() : '';
		startDate = nextStart;
		endDate = nextEnd;
		onRangeChange?.({ startDate: nextStart, endDate: nextEnd });
		if (nextStart && nextEnd) {
			open = false;
		}
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger {id} {disabled}>
		{#snippet child({ props })}
			<Button
				{...props}
				type="button"
				variant="outline"
				{disabled}
				class={cn(
					'h-10 w-full justify-between rounded-xl px-3 font-semibold shadow-none!',
					!hasValue && 'text-muted-foreground',
					className,
				)}
			>
				<span class="truncate">{label}</span>
				<IconCalendar data-icon="inline-end" stroke={2} />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto overflow-hidden rounded-2xl p-0" align="start">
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
		{#if clearable && (startDate || endDate)}
			<div class="border-border flex justify-end border-t p-2">
				<Button
					type="button"
					variant="ghost"
					size="xs"
					onclick={() => {
						startDate = '';
						endDate = '';
						onRangeChange?.({ startDate: '', endDate: '' });
						open = false;
					}}
				>
					<IconX data-icon="inline-start" stroke={2} />
					Hapus
				</Button>
			</div>
		{/if}
	</Popover.Content>
</Popover.Root>
