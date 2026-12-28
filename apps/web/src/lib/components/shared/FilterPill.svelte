<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { cn } from '#lib/utils/cn.js';

	export interface FilterPillOption {
		value: string;
		label: string;
	}

	let {
		label,
		options,
		value = $bindable('all'),
		allValue = 'all',
		disabled = false,
		onChange,
		class: className,
	}: {
		label: string;
		options: readonly FilterPillOption[];
		value?: string;
		allValue?: string;
		disabled?: boolean;
		onChange?: (next: string) => void;
		class?: string;
	} = $props();

	let isActive = $derived(value !== allValue);
	let displayLabel = $derived(
		isActive
			? (options.find((opt) => opt.value === value)?.label ?? label)
			: label,
	);

	function select(next: string) {
		value = next;
		onChange?.(next);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger {disabled}>
		{#snippet child({ props })}
			<button
				{...props}
				type="button"
				{disabled}
				class={cn(
					'inline-flex h-9.5 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45',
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
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-max min-w-44 rounded-xl p-1">
		{#each options as option (option.value)}
			{const selected = $derived(value === option.value)}
			<DropdownMenu.Item
				class={cn(
					'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap',
					selected && 'bg-brand-soft/40 text-brand-ink font-semibold',
				)}
				onclick={() => select(option.value)}
			>
				<span>{option.label}</span>
				{#if selected}
					<IconCheck class="size-4 shrink-0" stroke={2.5} />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
