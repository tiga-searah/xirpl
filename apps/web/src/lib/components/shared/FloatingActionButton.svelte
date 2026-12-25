<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import type { Component } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';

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
					'animate-spring-pop fixed right-5 bottom-6 z-30 size-14 rounded-full md:right-8 md:bottom-8 [&_svg:not([class*=size-])]:size-6',
					className,
				)}
			>
				<Icon stroke={2.5} />
			</Button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content side="left">{label}</Tooltip.Content>
</Tooltip.Root>
