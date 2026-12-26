<script lang="ts">
	import type { Component } from 'svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { cn } from '#lib/utils/cn.js';

	type StatColor = 'blue' | 'indigo' | 'purple';

	const COLOR_STYLES: Record<StatColor, { box: string; icon: string }> = {
		blue: {
			box: 'bg-blue-100 dark:bg-blue-900/30',
			icon: 'text-blue-600 dark:text-blue-400',
		},
		indigo: {
			box: 'bg-indigo-100 dark:bg-indigo-900/30',
			icon: 'text-indigo-600 dark:text-indigo-400',
		},
		purple: {
			box: 'bg-purple-100 dark:bg-purple-900/30',
			icon: 'text-purple-600 dark:text-purple-400',
		},
	};

	let {
		icon: Icon,
		label,
		value,
		color = 'blue',
	}: {
		icon: Component<{ class?: string }>;
		label: string;
		value: string;
		color?: StatColor;
	} = $props();

	let styles = $derived(COLOR_STYLES[color]);
</script>

<Card.Root class="flex-row items-center gap-4 p-4">
	<div
		class={cn(
			'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border',
			styles.box,
		)}
	>
		<Icon class={cn('h-5 w-5', styles.icon)} />
	</div>
	<div class="min-w-0">
		<p class="text-xs font-medium text-muted-foreground">{label}</p>
		<p class="truncate font-semibold text-foreground tabular-nums">{value}</p>
	</div>
</Card.Root>
