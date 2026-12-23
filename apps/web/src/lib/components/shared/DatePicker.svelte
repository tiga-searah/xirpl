<script lang="ts">
	import {
		DateFormatter,
		type DateValue,
		getLocalTimeZone,
		parseDate,
	} from '@internationalized/date';
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Calendar } from '#lib/components/ui/calendar/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils/cn.js';

	const df = new DateFormatter('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	let {
		value = $bindable(''),
		id,
		placeholder = 'Pilih tanggal',
		disabled = false,
		clearable = false,
		class: className,
		onValueChange,
	}: {
		value?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		clearable?: boolean;
		class?: string;
		onValueChange?: (next: string) => void;
	} = $props();

	let open = $state(false);
	let parsedValue = $derived.by((): DateValue | undefined => {
		if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
		try {
			return parseDate(value);
		} catch {
			return undefined;
		}
	});
	let label = $derived(
		parsedValue
			? df.format(parsedValue.toDate(getLocalTimeZone()))
			: placeholder,
	);

	function handleSelect(next: DateValue | undefined) {
		const iso = next ? next.toString() : '';
		value = iso;
		onValueChange?.(iso);
		if (next) open = false;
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
					!parsedValue && 'text-muted-foreground',
					className,
				)}
			>
				<span class="truncate">{label}</span>
				<IconCalendar data-icon="inline-end" stroke={2} />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto overflow-hidden p-0" align="start">
		<Calendar
			type="single"
			value={parsedValue}
			captionLayout="dropdown"
			onValueChange={handleSelect}
		/>
		{#if clearable && value}
			<div class="border-border flex justify-end border-t p-2">
				<Button
					type="button"
					variant="ghost"
					size="xs"
					onclick={() => {
						value = '';
						onValueChange?.('');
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
