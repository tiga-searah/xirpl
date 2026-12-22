<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconSparklesFilled from '@tabler/icons-svelte-runes/icons/sparkles-filled';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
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

<section class="flex flex-col">
	<SectionHeader
		title="Misi Aktif"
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
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-6">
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
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-6">
			<Empty.Header>
				<Empty.Media variant="icon">
					<IconTarget stroke={2} />
				</Empty.Media>
				<Empty.Title class="text-sm">Belum ada misi aktif</Empty.Title>
				<Empty.Description class="text-xs">
					Cek lagi nanti untuk tantangan harian baru.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col">
			{#each visibleQuests as quest, i (quest.id)}
				{#if i > 0}
					<Separator />
				{/if}
				<div class="flex flex-col gap-2 py-3">
					<div class="flex items-start justify-between gap-2">
						<div class="flex min-w-0 flex-col gap-0.5">
							<span class="truncate text-sm font-bold text-foreground">
								{quest.name}
							</span>
							<span class="text-muted-foreground text-xs tabular-nums">
								{quest.kind === 'weekly' ? 'Mingguan' : 'Harian'} ·
								{quest.progress}/{quest.target}
							</span>
						</div>
						{#if quest.status === 'completed'}
							<Badge variant="success" class="shrink-0">
								<IconCheck stroke={2.5} />
								Selesai
							</Badge>
						{:else}
							<Badge variant="outline" class="shrink-0">
								<IconSparklesFilled class="text-xp-ink" />
								+{quest.xpReward} XP
							</Badge>
						{/if}
					</div>
					<Progress
						value={Math.min(quest.target, quest.progress)}
						max={Math.max(1, quest.target)}
						class="h-2.5"
					/>
				</div>
			{/each}
		</div>
	{/if}
</section>
