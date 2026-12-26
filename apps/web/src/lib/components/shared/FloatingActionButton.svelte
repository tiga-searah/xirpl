<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import { Portal } from 'bits-ui';
	import type { Component } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';

	const ui = getUiContext();

	let {
		label = 'Tambah',
		icon: Icon = IconPlus,
		onclick,
		class: className,
	}: {
		label?: string;
		icon?: Component;
		onclick: () => void;
		class?: string;
	} = $props();
</script>

<Portal>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					size="icon"
					aria-label={label}
					{onclick}
					class={cn(
						'animate-spring-pop fixed right-4 bottom-[calc(4rem+var(--safe-bottom)+1rem)] z-30 size-14 rounded-full transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none md:right-8 md:bottom-8 md:translate-y-0 [&_svg:not([class*=size-])]:size-6',
						ui.bottomNavHidden ? 'translate-y-16' : 'translate-y-0',
						className,
					)}
				>
					<Icon stroke={2.5} />
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content side="left">{label}</Tooltip.Content>
	</Tooltip.Root>
</Portal>
