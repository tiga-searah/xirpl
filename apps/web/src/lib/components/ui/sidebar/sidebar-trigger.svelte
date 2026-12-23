<script lang="ts">
	import IconLayoutSidebar from '@tabler/icons-svelte-runes/icons/layout-sidebar';
	import { mergeProps } from 'bits-ui';
	import type { ComponentProps } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { useSidebar } from './context.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		onclick,
		...restProps
	}: ComponentProps<typeof Button> & {
		onclick?: (e: MouseEvent) => void;
	} = $props();

	const sidebar = useSidebar();
</script>

<Tooltip.Root>
	<Tooltip.Trigger>
		{#snippet child({ props: tooltipProps })}
			<Button
				bind:ref
				{...mergeProps(tooltipProps, restProps)}
				data-sidebar="trigger"
				data-slot="sidebar-trigger"
				variant="ghost"
				size="icon-sm"
				class={cn('hidden md:inline-flex', className)}
				type="button"
				onclick={(e: MouseEvent) => {
					onclick?.(e);
					sidebar.toggle();
				}}
			>
				<IconLayoutSidebar class="cn-rtl-flip" />
				<span class="sr-only">Buka/tutup sidebar</span>
			</Button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content>Buka/tutup sidebar</Tooltip.Content>
</Tooltip.Root>
