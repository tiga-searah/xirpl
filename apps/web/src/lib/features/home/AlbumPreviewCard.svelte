<script lang="ts">
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	interface AlbumItem {
		id: string;
		title: string;
		description: string | null;
		coverUrl: string | null;
		mediaCount: number;
		createdAt: string | Date;
	}

	let albums = $state.raw<AlbumItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.albums.get({ query: { page: 1, limit: 4 } });
			albums = (unwrapApi(response).data as AlbumItem[]).slice(0, 4);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Album belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<section id="pictures" class="scroll-mt-20">
	<SectionHeader
		title="Album"
		desc="Dokumentasi foto dan video kegiatan kelas XI RPL"
		href="/albums"
	/>

	{#if loading}
		<div class="grid grid-cols-2 gap-4 md:grid-cols-4">
			{#each [0, 1, 2, 3] as i (i)}
				<div class="flex flex-col gap-2">
					<Skeleton class="aspect-4/5 w-full rounded-2xl" />
					<Skeleton class="h-4 w-3/4 rounded-md" />
					<Skeleton class="h-3 w-1/3 rounded-md" />
				</div>
			{/each}
		</div>
	{:else if error}
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
			<Empty.Header>
				<Empty.Title>Album belum bisa dimuat</Empty.Title>
				<Empty.Description>{error}</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" onclick={() => void load()}>Coba lagi</Button>
			</Empty.Content>
		</Empty.Root>
	{:else if albums.length === 0}
		<Empty.Root
			class="border-border bg-card rounded-3xl border-2 border-dashed p-8"
		>
			<Empty.Header>
				<XiRplMascot pose="cozy" size={148} class="h-auto w-full max-w-36" />
				<Empty.Title>Belum ada album</Empty.Title>
				<Empty.Description>
					Dokumentasi kelas akan tampil di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="anim-stagger grid grid-cols-2 gap-4 md:grid-cols-4">
			{#each albums as album (album.id)}
				<a
					href={`/albums/${album.id}`}
					class="group flex flex-col gap-2 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<div
						class="elevation-2 border-border bg-secondary relative aspect-4/5 w-full overflow-hidden rounded-2xl"
					>
						{#if album.coverUrl}
							<img
								src={album.coverUrl}
								alt={`Album ${album.title}`}
								loading="lazy"
								decoding="async"
								class="absolute inset-0 size-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
							>
						{:else}
							<div class="flex size-full items-center justify-center">
								<IconPhoto
									class="text-muted-foreground size-10"
									stroke={1.75}
								/>
							</div>
						{/if}
					</div>
					<div class="px-1">
						<p
							class="truncate text-sm font-semibold text-foreground md:text-base"
						>
							{album.title}
						</p>
						<p class="text-muted-foreground text-xs font-medium tabular-nums">
							{album.mediaCount} media
						</p>
					</div>
				</a>
			{/each}
		</div>

		<a
			href="/albums"
			class="elevation-2 border-brand/40 bg-card text-brand-ink mt-5 inline-flex h-11 items-center rounded-2xl px-5 text-sm font-medium"
		>
			Lihat semua album →
		</a>
	{/if}
</section>
