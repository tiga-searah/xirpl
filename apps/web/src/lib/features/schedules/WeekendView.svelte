<script lang="ts">
	import type { Snippet } from 'svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		dayWeekend,
		action,
	}: {
		dayWeekend: string;
		action?: Snippet;
	} = $props();
</script>

<Card.Root
	class="weekend-card items-center gap-4 rounded-3xl p-8 text-center sm:p-12"
>
	<div class="w-full max-w-64">
		<XiRplMascot size={280} pose="sleep" class="h-auto w-full" />
	</div>
	<h2 class="font-display text-3xl font-semibold text-foreground sm:text-4xl">
		Happy {dayWeekend}
	</h2>
	<p class="max-w-md text-base font-medium text-muted-foreground sm:text-lg">
		Ngapain lihat jadwal pas hari {dayWeekend || 'libur'}? Pengen sekolah tah?
	</p>
	{#if action}
		<div class="pt-1">
			{@render action()}
		</div>
	{/if}
</Card.Root>
