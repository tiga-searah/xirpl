<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	type QuestItem = Treaty.Data<
		typeof api.gamification.quests.get
	>['data'][number];

	let quests = $state<QuestItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	function calcPercent(progress: number, target: number): number {
		return target > 0
			? Math.min(100, Math.round((progress / target) * 100))
			: 0;
	}

	async function load() {
		loading = true;
		error = null;
		try {
			quests = unwrapApi(await api.gamification.quests.get()).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error = err instanceof ApiError ? err.message : 'Misi belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if error}
	<Alert.Root variant="destructive">
		<Alert.Description
			class="flex flex-wrap items-center justify-between gap-2"
		>
			<span>{error}</span>
			<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
		</Alert.Description>
	</Alert.Root>
{:else if loading && quests.length === 0}
	<div class="divide-y divide-border border-y border-border">
		<Skeleton class="h-20 w-full rounded-none" />
		<Skeleton class="h-20 w-full rounded-none" />
		<Skeleton class="h-20 w-full rounded-none" />
	</div>
{:else if quests.length === 0}
	<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
		<Empty.Header>
			<Empty.Media variant="icon"><IconTarget /></Empty.Media>
			<Empty.Title>Belum ada misi aktif</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<div class="border-y border-border">
		<ul class="anim-stagger divide-y divide-border">
			{#each quests as quest (quest.id)}
				<li
					class={quest.status === 'completed'
						? 'flex flex-col gap-3 bg-success-soft/20 px-5 py-4 transition-colors hover:bg-success-soft/30 sm:flex-row sm:items-center sm:justify-between'
						: 'flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between'}
				>
					<div class="flex min-w-0 flex-1 items-start gap-3">
						{#if quest.status === 'completed'}
							<IconCheck
								class="mt-0.5 size-5 shrink-0 text-success-ink"
								stroke={2.25}
							/>
						{:else}
							<IconTarget
								class="mt-0.5 size-5 shrink-0 text-muted-foreground"
								stroke={2}
							/>
						{/if}
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
								<h3 class="font-display text-base font-semibold">
									{quest.name}
								</h3>
								<span class="text-muted-foreground text-xs font-medium">
									{quest.kind === 'daily' ? 'Harian' : 'Mingguan'}
								</span>
							</div>
							<p class="text-muted-foreground mt-0.5 text-sm">
								{quest.description}
							</p>
						</div>
					</div>

					<div class="flex shrink-0 flex-col gap-1.5 pl-8 sm:w-52 sm:pl-0">
						<div
							class="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums"
						>
							<span class="text-muted-foreground">
								{quest.progress} / {quest.target}
							</span>
							<span
								class={quest.status === 'completed'
									? 'text-success-ink'
									: 'text-xp-ink'}
							>
								{#if quest.status === 'completed'}
									Selesai
								{:else}
									+{quest.xpReward} XP
								{/if}
							</span>
						</div>
						<Progress value={calcPercent(quest.progress, quest.target)} />
					</div>
				</li>
			{/each}
		</ul>
	</div>
{/if}
