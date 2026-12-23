<script lang="ts">
	import {
		DateFormatter,
		type DateValue,
		getLocalTimeZone,
		parseDate,
	} from '@internationalized/date';
	import IconCalendarTime from '@tabler/icons-svelte-runes/icons/calendar-time';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Calendar } from '#lib/components/ui/calendar/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { cn } from '#lib/utils/cn.js';

	const df = new DateFormatter('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	const HOURS = Array.from({ length: 24 }, (_, idx) =>
		String(idx).padStart(2, '0'),
	);
	const MINUTES = Array.from({ length: 60 }, (_, idx) =>
		String(idx).padStart(2, '0'),
	);

	let {
		value = $bindable(''),
		id,
		placeholder = 'Pilih tanggal & waktu',
		disabled = false,
		clearable = true,
		class: className,
	}: {
		value?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		clearable?: boolean;
		class?: string;
	} = $props();

	let open = $state(false);
	let parts = $derived.by(() => {
		const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(value);
		if (!match) return { date: '', hour: '08', minute: '00' };
		return {
			date: match[1] ?? '',
			hour: match[2] ?? '08',
			minute: match[3] ?? '00',
		};
	});
	let parsedDate = $derived.by((): DateValue | undefined => {
		if (!parts.date) return undefined;
		try {
			return parseDate(parts.date);
		} catch {
			return undefined;
		}
	});
	let label = $derived(
		parsedDate
			? `${df.format(parsedDate.toDate(getLocalTimeZone()))}, ${parts.hour}:${parts.minute} WIB`
			: placeholder,
	);

	function updateDateTime(nextDate: string, nextHour: string, nextMin: string) {
		if (!nextDate) {
			value = '';
			return;
		}
		value = `${nextDate}T${nextHour}:${nextMin}`;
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
					!parsedDate && 'text-muted-foreground',
					className,
				)}
			>
				<span class="truncate">{label}</span>
				<IconCalendarTime data-icon="inline-end" stroke={2} />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto overflow-hidden p-0" align="start">
		<Calendar
			type="single"
			value={parsedDate}
			captionLayout="dropdown"
			onValueChange={(next) => {
				if (next) updateDateTime(next.toString(), parts.hour, parts.minute);
			}}
		/>
		<div
			class="border-border flex items-center justify-between gap-2 border-t p-3"
		>
			<div class="flex items-center gap-1.5">
				<Select.Root
					type="single"
					value={parts.hour}
					onValueChange={(next) => {
						if (next && parts.date)
							updateDateTime(parts.date, next, parts.minute);
					}}
				>
					<Select.Trigger class="h-9 w-18 rounded-lg tabular-nums">
						{parts.hour}
					</Select.Trigger>
					<Select.Content class="max-h-56">
						<Select.Group>
							{#each HOURS as h (h)}
								<Select.Item value={h} label={h}>{h}</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
				<span class="text-muted-foreground font-bold">:</span>
				<Select.Root
					type="single"
					value={parts.minute}
					onValueChange={(next) => {
						if (next && parts.date)
							updateDateTime(parts.date, parts.hour, next);
					}}
				>
					<Select.Trigger class="h-9 w-18 rounded-lg tabular-nums">
						{parts.minute}
					</Select.Trigger>
					<Select.Content class="max-h-56">
						<Select.Group>
							{#each MINUTES as m (m)}
								<Select.Item value={m} label={m}>{m}</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
				<span class="text-muted-foreground text-xs font-semibold">WIB</span>
			</div>

			{#if clearable && value}
				<Button
					type="button"
					variant="ghost"
					size="xs"
					onclick={() => {
						value = '';
						open = false;
					}}
				>
					<IconX data-icon="inline-start" stroke={2} />
					Hapus
				</Button>
			{/if}
		</div>
	</Popover.Content>
</Popover.Root>
