<script lang="ts">
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import { Command as CommandPrimitive } from 'bits-ui';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		value = $bindable(''),
		...restProps
	}: CommandPrimitive.InputProps = $props();
</script>

<div data-slot="command-input-wrapper" class="p-2 pb-1">
	<InputGroup.Root
		class="bg-card border-border focus-within:border-brand focus-within:ring-brand/25 h-10! rounded-xl! border-2 shadow-none! transition-colors focus-within:ring-3 *:data-[slot=input-group-addon]:pl-3!"
	>
		<CommandPrimitive.Input
			{value}
			data-slot="command-input"
			class={cn(
				'placeholder:text-muted-foreground w-full border-0! bg-transparent! text-sm shadow-none! ring-0! outline-hidden focus-visible:ring-0! disabled:cursor-not-allowed disabled:opacity-50',
				className,
			)}
			{...restProps}
		>
			{#snippet child({ props })}
				<InputGroup.Input {...props} bind:value bind:ref />
			{/snippet}
		</CommandPrimitive.Input>
		<InputGroup.Addon>
			<IconSearch
				class="text-muted-foreground group-focus-within/input-group:text-brand-ink size-4 shrink-0 transition-colors"
			/>
		</InputGroup.Addon>
	</InputGroup.Root>
</div>
