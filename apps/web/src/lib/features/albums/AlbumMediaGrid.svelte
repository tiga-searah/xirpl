<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import type { api } from '#lib/api/client.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils/cn.js';

	type AlbumDetail = Treaty.Data<ReturnType<typeof api.albums>['get']>['data'];
	type AlbumMedia = AlbumDetail['media'][number];

	let {
		albumTitle,
		mediaList,
		selectMode,
		selectedIdSet,
		canDelete,
		onOpenLightbox,
		onToggleSelect,
		onRequestDelete,
	}: {
		albumTitle: string;
		mediaList: AlbumMedia[];
		selectMode: boolean;
		selectedIdSet: Set<string>;
		canDelete: boolean;
		onOpenLightbox: (index: number) => void;
		onToggleSelect: (id: string) => void;
		onRequestDelete: (item: AlbumMedia) => void;
	} = $props();
</script>

<div class="columns-2 gap-2.5 sm:columns-3 sm:gap-3 lg:columns-4">
	{#each mediaList as item, index (item.id)}
		{const isSelected = $derived(selectedIdSet.has(item.id))}
		<div
			class={cn(
				'group relative mb-2.5 break-inside-avoid overflow-hidden rounded-lg sm:mb-3',
				selectMode && isSelected && 'ring-brand ring-2',
			)}
		>
			<button
				type="button"
				onclick={() =>
					selectMode ? onToggleSelect(item.id) : onOpenLightbox(index)}
				aria-pressed={selectMode ? isSelected : undefined}
				aria-label={selectMode
					? `${isSelected ? 'Batal pilih' : 'Pilih'} media ${index + 1}`
					: `Buka album ${albumTitle}, media ${index + 1} dari ${mediaList.length}`}
				class="photo-tile bg-muted/50 focus-visible:ring-ring block w-full overflow-hidden rounded-lg focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none"
			>
				{#if item.url && item.type === 'image'}
					<img
						src={item.url}
						alt={item.caption ?? `Foto ${index + 1} album ${albumTitle}`}
						loading={index < 6 ? 'eager' : 'lazy'}
						decoding="async"
						fetchpriority={index < 6 ? 'high' : undefined}
						class="h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
					>
				{:else if item.url && item.type === 'video'}
					<div class="relative">
						<video
							src={item.url}
							class="h-auto w-full object-cover"
							muted
							preload="metadata"
						>
							<track kind="captions">
						</video>
						<span
							class="absolute inset-0 flex items-center justify-center bg-black/25"
							aria-hidden="true"
						>
							<span
								class="flex size-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs"
							>
								<IconPlayerPlay class="size-5 translate-x-px" />
							</span>
						</span>
					</div>
				{:else}
					<div class="flex aspect-square w-full items-center justify-center">
						<IconPhoto class="text-muted-foreground size-8" />
					</div>
				{/if}
			</button>
			{#if selectMode}
				<span
					class={cn(
						'pointer-events-none absolute top-2 left-2 flex size-6 items-center justify-center rounded-md border-2 transition-colors',
						isSelected
							? 'border-brand bg-brand text-brand-fg'
							: 'border-white/90 bg-black/40 text-transparent',
					)}
					aria-hidden="true"
				>
					<IconCheck class="size-4" stroke={2.5} />
				</span>
			{:else if canDelete}
				<Button
					variant="destructive"
					size="icon-sm"
					aria-label="Hapus media"
					onclick={() => onRequestDelete(item)}
					class="absolute top-2 right-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
				>
					<IconTrash />
				</Button>
			{/if}
		</div>
	{/each}
</div>

<style>
	@keyframes tile-fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.photo-tile {
		animation: tile-fade 0.3s ease-out both;
	}
</style>
