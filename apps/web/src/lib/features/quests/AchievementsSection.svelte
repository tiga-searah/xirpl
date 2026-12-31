<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { groupAchievementsByFamily } from '#lib/features/profile/achievement-groups.js';

	type AchievementItem = Treaty.Data<
		typeof api.gamification.achievements.get
	>['data'][number];

	let achievements = $state<AchievementItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let achievementGroups = $derived(groupAchievementsByFamily(achievements));

	function calcPercent(progress: number, target: number): number {
		return target > 0
			? Math.min(100, Math.round((progress / target) * 100))
			: 0;
	}

	async function load() {
		loading = true;
		error = null;
		try {
			achievements = unwrapApi(await api.gamification.achievements.get()).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Pencapaian belum bisa dimuat.';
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
{:else if loading && achievementGroups.length === 0}
	<div class="divide-y divide-border border-y border-border">
		<Skeleton class="h-24 w-full rounded-none" />
		<Skeleton class="h-24 w-full rounded-none" />
		<Skeleton class="h-24 w-full rounded-none" />
	</div>
{:else if achievementGroups.length === 0}
	<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
		<Empty.Header>
			<Empty.Media variant="icon"><IconTrophy /></Empty.Media>
			<Empty.Title>Belum ada pencapaian</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<div class="border-y border-border">
		<ul class="anim-stagger divide-y divide-border">
			{#each achievementGroups as group (group.family)}
				<li
					class={group.unlockedCount === group.totalCount
						? 'flex flex-col gap-3 bg-success-soft/20 px-5 py-4 transition-colors hover:bg-success-soft/30 sm:flex-row sm:items-center sm:justify-between'
						: 'flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between'}
				>
					<div class="flex min-w-0 flex-1 items-center gap-4">
						<LencanaBadge
							family={group.family}
							tier={group.displayTier}
							locked={group.displayLocked}
							label={String(group.displayTarget)}
							class="size-14 shrink-0"
						/>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<h3 class="font-display text-base font-semibold">
									{group.name}
								</h3>
								<span
									class={group.unlockedCount === group.totalCount
										? 'rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-success-ink'
										: 'rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground'}
								>
									{group.progressLabel}
								</span>
							</div>
							<p class="text-muted-foreground mt-0.5 text-sm">
								{group.description}
							</p>
						</div>
					</div>

					<div class="flex shrink-0 flex-col gap-1.5 pl-18 sm:w-56 sm:pl-0">
						<p class="text-xs font-medium text-foreground/80 sm:text-right">
							{group.hintLabel}
						</p>
						<div
							class="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums"
						>
							<span class="text-muted-foreground">
								{group.progress} / {group.displayTarget}
							</span>
							{#if group.unlockedCount === group.totalCount}
								<span class="text-success-ink">Lengkap</span>
							{:else}
								<span class="text-xp-ink">+{group.xpReward} XP</span>
							{/if}
						</div>
						<Progress
							value={calcPercent(group.progress, group.displayTarget)}
						/>
					</div>
				</li>
			{/each}
		</ul>
	</div>
{/if}
