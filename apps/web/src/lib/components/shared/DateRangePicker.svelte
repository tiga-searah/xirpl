<script lang="ts">
	import {
		DateFormatter,
		type DateValue,
		getLocalTimeZone,
		parseDate,
	} from '@internationalized/date';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import type { DateRange } from 'bits-ui';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { RangeCalendar } from '#lib/components/ui/range-calendar/index.js';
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
	<Popover.Content class="w-auto p-0" align="start">
		<RangeCalendar
			value={calendarRange}
			captionLayout="dropdown"
			onValueChange={handleRangeChange}
		/>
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
