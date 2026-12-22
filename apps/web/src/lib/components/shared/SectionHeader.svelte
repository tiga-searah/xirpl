<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import { Button } from '#lib/components/ui/button/index.js';

	let {
		title,
		desc,
		href,
		linkLabel = 'Lihat semua',
	}: {
		title: string;
		desc?: string;
		href?: string;
		linkLabel?: string;
	} = $props();
</script>

<header class="mb-5 flex flex-wrap items-end justify-between gap-3">
	<div class="flex flex-col gap-0.5">
		<h2
			class="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl"
		>
			{title}
		</h2>
		{#if desc}
			<p class="text-muted-foreground text-sm font-medium md:text-base">
				{desc}
			</p>
		{/if}
	</div>

	{#if href}
		<Button variant="ghost" size="sm" {href}>
			{linkLabel}
			<IconArrowRight data-icon="inline-end" stroke={2} />
		</Button>
	{/if}
</header>
