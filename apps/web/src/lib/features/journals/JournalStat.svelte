<script lang="ts" module>
	export const STAT_TONES = {
		brand: 'text-sky-600/80 dark:text-sky-400/80',
		success: 'text-emerald-600/80 dark:text-emerald-400/80',
		warning: 'text-amber-600/80 dark:text-amber-400/80',
		streak: 'text-orange-600/80 dark:text-orange-400/80',
		danger: 'text-rose-600/80 dark:text-rose-400/80',
		emerald: 'text-emerald-600/80 dark:text-emerald-400/80',
		orange: 'text-orange-600/80 dark:text-orange-400/80',
		sky: 'text-sky-600/80 dark:text-sky-400/80',
		rose: 'text-rose-600/80 dark:text-rose-400/80',
	} as const;

	export type StatTone = keyof typeof STAT_TONES;
</script>

<script lang="ts">
	import type { Component } from 'svelte';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { cn } from '#lib/utils/cn.js';

	let {
		icon: Icon,
		label,
		value,
		hint,
		tone = 'brand',
		info,
	}: {
		icon: Component<{ class?: string; stroke?: number }> | typeof StreakIcon;
		label: string;
		value: string | number;
		hint: string;
		tone?: StatTone;
		info?: string;
	} = $props();
</script>

<Card.Root>
	<Card.Content
		class="flex items-start justify-between gap-3 px-4 py-1 sm:px-5"
	>
		<div class="min-w-0 space-y-1">
			<p
				class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
			>
				<span class="truncate">{label}</span>
				{#if info}
					<InfoHint {label} text={info} />
				{/if}
			</p>
			<p
				class="font-display text-2xl leading-tight font-semibold text-foreground tabular-nums sm:text-3xl dark:text-white"
			>
				{value}
			</p>
			<p class="truncate text-xs text-muted-foreground tabular-nums">
				{hint}
			</p>
		</div>
		{#if Icon === StreakIcon}
			<StreakIcon state="active" class="size-5 shrink-0" />
		{:else}
			<Icon class={cn('size-5 shrink-0', STAT_TONES[tone])} stroke={2} />
		{/if}
	</Card.Content>
</Card.Root>
