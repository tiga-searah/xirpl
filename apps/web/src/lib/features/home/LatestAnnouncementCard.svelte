<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { formatWibShortDate } from '#lib/utils/format.js';
	import type { AnnouncementSummaryItem } from './types.js';

	let items = $state.raw<AnnouncementSummaryItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.announcements.get({
				query: { page: 1, limit: 2 },
			});
			items = unwrapApi(response).data as AnnouncementSummaryItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Pengumuman belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<section id="announcements" class="scroll-mt-20">
	<SectionHeader
		title="Informasi"
		desc="Pengumuman terbaru dari kelas XI RPL"
		href="/announcements"
		linkLabel="Semua pengumuman"
	/>

	{#if loading}
		<div class="grid gap-4 md:grid-cols-2">
			<Skeleton class="h-28 rounded-2xl" />
			<Skeleton class="h-28 rounded-2xl" />
		</div>
	{:else if error}
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
			<Empty.Header>
				<Empty.Title class="text-sm">Pengumuman gagal dimuat</Empty.Title>
				<Empty.Description class="text-xs">{error}</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" size="sm" onclick={() => void load()}>
					Coba lagi
				</Button>
			</Empty.Content>
		</Empty.Root>
	{:else if items.length === 0}
		<div
			class="border-border bg-card flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center"
		>
			<XiRplMascot pose="cozy" size={140} class="h-auto w-full max-w-36" />
			<p class="text-muted-foreground font-medium">
				Belum ada informasi terbaru
			</p>
		</div>
	{:else}
		<div class="grid gap-4 md:grid-cols-2">
			{#each items as item (item.id)}
				<a
					href="/announcements"
					class="elevation-1 border-border bg-card hover:bg-muted/40 flex min-w-0 flex-col gap-2 rounded-2xl border-2 p-5 transition-colors"
				>
					<div class="flex min-w-0 items-start justify-between gap-2">
						<h3
							class="font-sans line-clamp-1 min-w-0 wrap-break-word text-base font-semibold text-foreground"
						>
							{item.title}
						</h3>
						{#if item.rsvpEnabled}
							<Badge
								variant={item.myRsvp ? 'success' : 'secondary'}
								class="shrink-0"
							>
								{item.myRsvp ? 'Ikut' : `${item.rsvpCount} ikut`}
							</Badge>
						{/if}
					</div>
					<p
						class="text-muted-foreground line-clamp-2 min-w-0 wrap-break-word text-sm leading-relaxed"
					>
						{item.content}
					</p>
					<div class="mt-auto flex min-w-0 items-center gap-2 pt-2">
						{#if item.creator}
							<UserAvatar
								name={item.creator.displayName}
								src={item.creator.avatarUrl}
								size="sm"
								class="size-6 shrink-0 text-[10px]"
							/>
							<span
								class="text-muted-foreground min-w-0 truncate text-xs font-medium"
							>
								{item.creator.displayName}
							</span>
						{/if}
						<span
							class="text-muted-foreground ml-auto shrink-0 text-xs tabular-nums"
						>
							{formatWibShortDate(item.createdAt)}
						</span>
					</div>
				</a>
			{/each}
		</div>
	{/if}
</section>
