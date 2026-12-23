<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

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
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon"
						{href}
						aria-label={linkLabel}
						class="size-10 shrink-0 rounded-xl [&_svg:not([class*=size-])]:size-5"
					>
						<IconArrowRight stroke={2.25} />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>{linkLabel}</Tooltip.Content>
		</Tooltip.Root>
	{/if}
</header>
