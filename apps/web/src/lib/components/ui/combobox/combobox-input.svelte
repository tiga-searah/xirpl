<script lang="ts">
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { Combobox as ComboboxPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils/cn.js';
	import { getComboboxContext } from './context.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		value = undefined,
		disabled = false,
		showTrigger = true,
		showClear = false,
		onClear,
		oninput,
		children,
		...restProps
	}: Omit<ComboboxPrimitive.InputProps, 'children'> & {
		value?: string;
		showTrigger?: boolean;
		showClear?: boolean;
		onClear?: () => void;
		children?: Snippet;
	} = $props();

	const ctx = getComboboxContext();
	let localValue = $state('');

	$effect(() => {
		void ctx?.selectionVersion;
		const external = value ?? ctx?.inputText;
		if (external !== undefined) {
			localValue = external;
		} else if (ref instanceof HTMLInputElement) {
			localValue = ref.value;
		}
	});

	const hasValue = $derived((value ?? localValue).length > 0);

	function handleInput(
		event: Event & { currentTarget: EventTarget & HTMLInputElement },
	) {
		const next = event.currentTarget.value;
		localValue = next;
		ctx?.notifyInput(next);
		oninput?.(event);
	}

	function handleClear() {
		localValue = '';
		if (ref instanceof HTMLInputElement) {
			ref.value = '';
			ref.dispatchEvent(new Event('input', { bubbles: true }));
			ref.focus();
			ctx?.clearValue(false);
		} else {
			ctx?.clearValue(true);
		}
		onClear?.();
	}
</script>

<fieldset
	data-slot="input-group"
	class={cn(
		'elevation-0 border-input bg-card focus-within:border-brand focus-within:ring-brand/25 has-[[aria-invalid=true]]:border-danger has-[[aria-invalid=true]]:ring-danger/25 has-[:disabled]:bg-muted group/input-group relative flex h-10 w-full min-w-0 items-center rounded-xl transition-colors outline-none focus-within:ring-3 has-[[aria-invalid=true]]:ring-3 has-[:disabled]:opacity-50',
		className,
	)}
>
	<ComboboxPrimitive.Input
		bind:ref
		{disabled}
		oninput={handleInput}
		data-slot="input-group-control"
		class="h-full min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
		{...restProps}
	/>
	<div
		data-slot="input-group-addon"
		class="flex shrink-0 items-center gap-0.5 pr-1.5"
	>
		{#if showClear && hasValue}
			<button
				type="button"
				data-slot="combobox-clear"
				aria-label="Hapus pilihan"
				{disabled}
				onclick={handleClear}
				class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
			>
				<IconX class="size-4" />
			</button>
		{/if}
		{#if showTrigger}
			<ComboboxPrimitive.Trigger
				{disabled}
				data-slot="combobox-trigger"
				class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
			>
				<IconChevronDown class="size-5" />
			</ComboboxPrimitive.Trigger>
		{/if}
	</div>
	{@render children?.()}
</fieldset>
