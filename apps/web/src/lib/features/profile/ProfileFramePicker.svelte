<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { cn } from '#lib/utils/cn.js';

	interface FrameEntry {
		item: { slug: string; name: string };
		ringClass: string;
	}

	let {
		ownedFrames,
		selectedFrameSlug = $bindable<string | null>(null),
		disabled = false,
		el = $bindable<HTMLElement | null>(null),
	}: {
		ownedFrames: FrameEntry[];
		selectedFrameSlug: string | null;
		disabled?: boolean;
		el?: HTMLElement | null;
	} = $props();
</script>

<section bind:this={el} class="flex flex-col gap-3 py-6">
	<h3 class="text-sm font-semibold text-foreground">Bingkai profil</h3>

	<div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
		<button
			type="button"
			{disabled}
			onclick={() => (selectedFrameSlug = null)}
			aria-pressed={selectedFrameSlug === null}
			class={cn(
				'flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				selectedFrameSlug === null
					? 'border-brand bg-brand-soft/30 ring-2 ring-brand/25'
					: 'border-border hover:border-foreground/30',
			)}
		>
			<span
				class="flex size-10 items-center justify-center rounded-full border-2 border-border bg-muted/60 text-muted-foreground"
				aria-hidden="true"
			>
				<IconX class="size-4" stroke={1.75} />
			</span>
			<span class="text-xs font-medium text-foreground">Tanpa</span>
		</button>

		{#each ownedFrames as entry (entry.item.slug)}
			<button
				type="button"
				{disabled}
				onclick={() => (selectedFrameSlug = entry.item.slug)}
				aria-pressed={selectedFrameSlug === entry.item.slug}
				class={cn(
					'flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
					selectedFrameSlug === entry.item.slug
						? 'border-brand bg-brand-soft/30 ring-2 ring-brand/30'
						: 'border-border hover:border-foreground/30',
				)}
			>
				<span
					class={cn('size-10 rounded-full border-2 bg-card', entry.ringClass)}
					aria-hidden="true"
				></span>
				<span class="line-clamp-1 text-xs font-medium text-foreground">
					{entry.item.name}
				</span>
			</button>
		{/each}
	</div>
</section>
