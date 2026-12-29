<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import { cn } from '#lib/utils/cn.js';

	interface BannerEntry {
		item: { slug: string; name: string };
		style: {
			className: string;
			inlineStyle?: string;
			patternClass?: string;
		};
	}

	let {
		ownedBanners,
		selectedBannerSlug = $bindable<string | null>(null),
		bannerUrl,
		disabled = false,
		el = $bindable<HTMLElement | null>(null),
	}: {
		ownedBanners: BannerEntry[];
		selectedBannerSlug: string | null;
		bannerUrl: string | null;
		disabled?: boolean;
		el?: HTMLElement | null;
	} = $props();
</script>

<section bind:this={el} class="flex flex-col gap-3 py-6">
	<div class="flex items-center justify-between gap-2">
		<h3 class="text-sm font-semibold text-foreground">Gaya banner</h3>
		{#if bannerUrl}
			<span class="text-xs font-medium text-brand-ink">Gambar kustom</span>
		{:else if selectedBannerSlug}
			<span class="text-xs text-muted-foreground">Gaya terpasang</span>
		{/if}
	</div>
	<p class="text-xs text-muted-foreground">
		Dipakai saat tidak ada gambar banner kustom
	</p>

	<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
		<button
			type="button"
			{disabled}
			onclick={() => (selectedBannerSlug = null)}
			aria-pressed={selectedBannerSlug === null}
			class={cn(
				'group flex flex-col overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				selectedBannerSlug === null
					? 'border-brand ring-2 ring-brand/30'
					: 'border-border hover:border-foreground/30',
			)}
		>
			<div
				class="relative flex h-12 w-full items-center justify-center bg-muted/60"
			>
				<IconPhoto class="size-4 text-muted-foreground" stroke={1.75} />
				{#if selectedBannerSlug === null}
					<span
						class="bg-brand text-primary-foreground absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full"
					>
						<IconCheck class="size-3" stroke={3} />
					</span>
				{/if}
			</div>
			<span class="px-2.5 py-1.5 text-xs font-medium text-foreground">
				Tanpa gaya
			</span>
		</button>

		{#each ownedBanners as entry (entry.item.slug)}
			<button
				type="button"
				{disabled}
				onclick={() => (selectedBannerSlug = entry.item.slug)}
				aria-pressed={selectedBannerSlug === entry.item.slug}
				class={cn(
					'group flex flex-col overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
					selectedBannerSlug === entry.item.slug
						? 'border-brand ring-2 ring-brand/30'
						: 'border-border hover:border-foreground/30',
				)}
			>
				<div
					class={cn('relative h-12 w-full', entry.style.className)}
					style={entry.style.inlineStyle}
				>
					<div
						class={cn('h-full w-full', entry.style.patternClass)}
						aria-hidden="true"
					></div>
					{#if selectedBannerSlug === entry.item.slug}
						<span
							class="bg-brand text-primary-foreground absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full"
						>
							<IconCheck class="size-3" stroke={3} />
						</span>
					{/if}
				</div>
				<span
					class="truncate px-2.5 py-1.5 text-xs font-medium text-foreground"
				>
					{entry.item.name}
				</span>
			</button>
		{/each}
	</div>
</section>
