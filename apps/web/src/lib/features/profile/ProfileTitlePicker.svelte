<script lang="ts">
	import { cn } from '#lib/utils/cn.js';

	interface TitleEntry {
		item: { slug: string; name: string };
		style: { className?: string } | null;
	}

	let {
		ownedTitles,
		selectedTitleSlug = $bindable<string | null>(null),
		disabled = false,
	}: {
		ownedTitles: TitleEntry[];
		selectedTitleSlug: string | null;
		disabled?: boolean;
	} = $props();
</script>

{#if ownedTitles.length > 0}
	<section class="flex flex-col gap-3 py-6">
		<h3 class="text-sm font-semibold text-foreground">Gelar</h3>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				{disabled}
				aria-pressed={selectedTitleSlug === null}
				onclick={() => (selectedTitleSlug = null)}
				class={cn(
					'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
					selectedTitleSlug === null
						? 'border-brand bg-brand-soft/40 text-brand-ink'
						: 'border-border text-muted-foreground hover:border-foreground/30',
				)}
			>
				Tanpa
			</button>
			{#each ownedTitles as entry (entry.item.slug)}
				<button
					type="button"
					{disabled}
					aria-pressed={selectedTitleSlug === entry.item.slug}
					onclick={() =>
						(selectedTitleSlug =
							selectedTitleSlug === entry.item.slug ? null : entry.item.slug)}
					class={cn(
						'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
						selectedTitleSlug === entry.item.slug
							? 'border-brand ring-2 ring-brand/25'
							: 'opacity-80 hover:opacity-100',
						entry.style?.className ?? 'border-border bg-muted text-foreground',
					)}
				>
					{entry.item.name}
				</button>
			{/each}
		</div>
	</section>
{/if}
