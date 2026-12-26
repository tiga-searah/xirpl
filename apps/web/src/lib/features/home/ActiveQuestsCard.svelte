<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import type { QuestItem } from './types.js';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	let items = $state.raw<QuestItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let visibleQuests = $derived(items.slice(0, 3));

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.gamification.quests.get();
			items = unwrapApi(response).data as QuestItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error = err instanceof ApiError ? err.message : 'Misi belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		refreshKey;
		void load();
	});
</script>

<section class="flex min-w-0 flex-col">
	<SectionHeader
		title="Misi"
		desc="Selesaikan untuk bonus XP"
		href="/quests"
		linkLabel="Semua"
	/>

	{#if loading}
		<div class="flex flex-col gap-3">
			{#each [0, 1] as i (i)}
				<Skeleton class="h-14 w-full rounded-xl" />
			{/each}
		</div>
	{:else if error}
		<Empty.Root class="rounded-2xl bg-muted/40 px-6 py-8">
			<Empty.Header>
				<Empty.Title class="text-sm">Misi gagal dimuat</Empty.Title>
				<Empty.Description class="text-xs">{error}</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" size="sm" onclick={() => void load()}>
					Coba lagi
				</Button>
			</Empty.Content>
		</Empty.Root>
	{:else if visibleQuests.length === 0}
		<Empty.Root class="rounded-2xl bg-muted/40 px-6 py-8">
			<Empty.Header>
				<Empty.Media variant="icon">
					<IconTarget stroke={2} />
				</Empty.Media>
				<Empty.Title class="text-sm font-semibold">
					Belum ada misi aktif
				</Empty.Title>
				<Empty.Description class="text-xs">
					Cek lagi nanti untuk misi baru
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col">
			{#each visibleQuests as quest, i (quest.id)}
				<div
					class="flex flex-col gap-2 py-3 {i > 0
						? 'border-t border-dashed border-border/80'
						: ''}"
				>
					<div class="flex items-start justify-between gap-3">
						<div class="flex min-w-0 flex-1 flex-col gap-0.5">
							<span class="truncate text-sm font-semibold text-foreground">
								{quest.name}
							</span>
							<span class="text-muted-foreground text-xs tabular-nums">
								{quest.kind === 'weekly' ? 'Mingguan' : 'Harian'} ·
								{quest.progress}/{quest.target}
							</span>
						</div>
						{#if quest.status === 'completed'}
							<span
								class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
							>
								<IconCheck class="size-3.5" stroke={2.5} />
								Selesai
							</span>
						{:else}
							<span
								class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-xp-ink tabular-nums"
							>
								<XpIcon class="size-3.5" />
								+{quest.xpReward} XP
							</span>
						{/if}
					</div>
					<Progress
						value={Math.min(quest.target, quest.progress)}
						max={Math.max(1, quest.target)}
						class="h-3"
					/>
				</div>
			{/each}
		</div>
	{/if}
</section>
