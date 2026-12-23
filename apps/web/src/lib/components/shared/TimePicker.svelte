<script lang="ts">
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { cn } from '#lib/utils/cn.js';

	const HOURS = Array.from({ length: 24 }, (_, idx) =>
		String(idx).padStart(2, '0'),
	);
	const MINUTES = Array.from({ length: 60 }, (_, idx) =>
		String(idx).padStart(2, '0'),
	);

	let {
		value = $bindable('07:00'),
		id,
		disabled = false,
		class: className,
	}: {
		value?: string;
		id?: string;
		disabled?: boolean;
		class?: string;
	} = $props();

	let open = $state(false);
	let parts = $derived.by(() => {
		const match = /^(\d{2}):(\d{2})$/.exec(value);
		return {
			hour: match?.[1] ?? '07',
			minute: match?.[2] ?? '00',
		};
	});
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
					'h-10 w-full justify-between rounded-xl px-3 font-semibold tabular-nums shadow-none!',
					className,
				)}
			>
				<span>{parts.hour}:{parts.minute}</span>
				<IconClock data-icon="inline-end" stroke={2} />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto p-3" align="start">
		<div class="flex items-center gap-1.5">
			<Select.Root
				type="single"
				value={parts.hour}
				onValueChange={(next) => {
					if (next) value = `${next}:${parts.minute}`;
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
					if (next) value = `${parts.hour}:${next}`;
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
		</div>
	</Popover.Content>
</Popover.Root>
