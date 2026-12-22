<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';

	interface QuestItem {
		id: string;
		slug: string;
		name: string;
		description: string;
		kind: string;
		xpReward: number;
		progress: number;
		target: number;
		status: 'active' | 'completed' | 'expired';
		completedAt: string | Date | null;
	}

	interface BadgeItem {
		slug: string;
		name: string;
		description: string;
		category: string;
		awarded: boolean;
		awardCount: number;
	}

	let quests = $state<QuestItem[]>([]);
	let badges = $state<BadgeItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const [questsRes, badgesRes] = await Promise.all([
				api.gamification.quests.get(),
				api.gamification.badges.get(),
			]);
			quests = unwrapApi(questsRes).data as QuestItem[];
			badges = unwrapApi(badgesRes).data as BadgeItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Misi dan lencana belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Misi & Lencana · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Misi"
		title="Misi & Lencana"
		desc="Selesaikan misi harian dan mingguan untuk mengumpulkan XP serta mengoleksi lencana."
	/>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<Tabs.Root value="quests" class="gap-6">
		<Tabs.List>
			<Tabs.Trigger value="quests">Misi</Tabs.Trigger>
			<Tabs.Trigger value="badges">Lencana</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="quests">
			{#if loading && quests.length === 0}
				<div class="grid gap-4 md:grid-cols-2">
					<Skeleton class="h-32 w-full rounded-2xl" />
					<Skeleton class="h-32 w-full rounded-2xl" />
				</div>
			{:else if quests.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconTarget /></Empty.Media>
						<Empty.Title>Belum ada misi aktif</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-4 md:grid-cols-2">
					{#each quests as quest (quest.id)}
						<Card.Root>
							<Card.Header>
								<div class="flex items-center justify-between gap-2">
									<Badge
										variant={quest.kind === 'daily' ? 'secondary' : 'outline'}
									>
										{quest.kind === 'daily' ? 'Harian' : 'Mingguan'}
									</Badge>
									<Badge
										variant={quest.status === 'completed'
											? 'success'
											: 'warning'}
										class="tabular-nums"
									>
										{#if quest.status === 'completed'}
											<IconCheck data-icon="inline-start" />
											Selesai
										{:else}
											+{quest.xpReward} XP
										{/if}
									</Badge>
								</div>
								<Card.Title class="font-display mt-2 text-lg">
									{quest.name}
								</Card.Title>
								<Card.Description>{quest.description}</Card.Description>
							</Card.Header>
							<Card.Content class="flex flex-col gap-2">
								<Progress
									value={quest.target > 0
										? Math.min(
												100,
												Math.round((quest.progress / quest.target) * 100),
											)
										: 0}
								/>
								<span
									class="text-muted-foreground text-xs font-semibold tabular-nums"
								>
									{quest.progress} / {quest.target}
								</span>
							</Card.Content>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="badges">
			{#if loading && badges.length === 0}
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton class="h-32 w-full rounded-2xl" />
					<Skeleton class="h-32 w-full rounded-2xl" />
				</div>
			{:else if badges.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconAward /></Empty.Media>
						<Empty.Title>Belum ada lencana</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each badges as badge (badge.slug)}
						<Card.Root class={badge.awarded ? '' : 'opacity-60'}>
							<Card.Header>
								<div class="flex items-center justify-between gap-2">
									<Badge variant="outline">{badge.category}</Badge>
									{#if badge.awarded}
										<Badge variant="success" class="tabular-nums">
											Dimiliki ×{badge.awardCount}
										</Badge>
									{:else}
										<Badge variant="secondary">Terkunci</Badge>
									{/if}
								</div>
								<Card.Title class="font-display mt-2 text-lg">
									{badge.name}
								</Card.Title>
								<Card.Description>{badge.description}</Card.Description>
							</Card.Header>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</Tabs.Content>
	</Tabs.Root>
</div>
