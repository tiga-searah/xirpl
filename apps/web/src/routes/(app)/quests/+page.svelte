<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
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
	import * as Table from '#lib/components/ui/table/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	const TIER_VARIANT = {
		bronze: 'outline',
		silver: 'secondary',
		gold: 'warning',
	} as const;

	let quests = $state<QuestItem[]>([]);
	let badges = $state<BadgeItem[]>([]);
	let achievements = $state<AchievementItem[]>([]);
	let xpLogs = $state<XpLogItem[]>([]);
	let xpMeta = $state<XpLogMeta | null>(null);
	let xpPage = $state(1);
	let loading = $state(true);
	let xpLoading = $state(false);
	let error = $state<string | null>(null);

	function tierVariant(tier: string) {
		return TIER_VARIANT[tier as keyof typeof TIER_VARIANT] ?? 'outline';
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const [questsRes, badgesRes, achievementsRes] = await Promise.all([
				api.gamification.quests.get(),
				api.gamification.badges.get(),
				api.gamification.achievements.get(),
			]);
			quests = unwrapApi(questsRes).data;
			badges = unwrapApi(badgesRes).data;
			achievements = unwrapApi(achievementsRes).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Misi, lencana, dan pencapaian belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function loadXpLogs(page: number) {
		xpLoading = true;
		try {
			const result = unwrapApi(
				await api.gamification['xp-logs'].get({
					query: { page, limit: 20 },
				}),
			);
			xpLogs = result.data;
			xpMeta = result.meta ?? null;
			xpPage = page;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Riwayat XP belum bisa dimuat.';
		} finally {
			xpLoading = false;
		}
	}

	onMount(() => {
		void load();
		void loadXpLogs(1);
	});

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

	interface AchievementItem {
		slug: string;
		family: string;
		name: string;
		description: string;
		tier: string;
		target: number;
		xpReward: number;
		decorationSlug: string | null;
		progress: number;
		unlocked: boolean;
		unlockedAt: string | Date | null;
	}

	interface XpLogItem {
		id: string;
		sourceType: string;
		amount: number;
		description: string | null;
		createdAt: string | Date;
	}

	interface XpLogMeta {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	}
</script>

<svelte:head>
	<title>Misi & Pencapaian · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Progres"
		title="Misi, Lencana & Pencapaian"
		desc="Selesaikan misi, pantau progres pencapaian, koleksi lencana, dan cek riwayat XP kamu."
	/>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => {
						void load();
						void loadXpLogs(xpPage);
					}}
				>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<Tabs.Root value="quests" class="gap-6">
		<Tabs.List>
			<Tabs.Trigger value="quests">Misi</Tabs.Trigger>
			<Tabs.Trigger value="achievements">Pencapaian</Tabs.Trigger>
			<Tabs.Trigger value="badges">Lencana</Tabs.Trigger>
			<Tabs.Trigger value="xp-logs">Log XP</Tabs.Trigger>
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

		<Tabs.Content value="achievements">
			{#if loading && achievements.length === 0}
				<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					<Skeleton class="h-36 w-full rounded-2xl" />
					<Skeleton class="h-36 w-full rounded-2xl" />
					<Skeleton class="h-36 w-full rounded-2xl" />
				</div>
			{:else if achievements.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconSparkles /></Empty.Media>
						<Empty.Title>Belum ada pencapaian</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					{#each achievements as item (item.slug)}
						<Card.Root class={item.unlocked ? '' : 'opacity-75'}>
							<Card.Header>
								<div class="flex flex-wrap items-center justify-between gap-2">
									<Badge variant={tierVariant(item.tier)}>
										{item.tier}
									</Badge>
									{#if item.unlocked}
										<Badge variant="success">
											<IconCheck data-icon="inline-start" />
											Terbuka
										</Badge>
									{:else}
										<Badge variant="secondary" class="tabular-nums">
											+{item.xpReward} XP
										</Badge>
									{/if}
								</div>
								<Card.Title class="font-display mt-2 text-lg">
									{item.name}
								</Card.Title>
								<Card.Description>{item.description}</Card.Description>
							</Card.Header>
							<Card.Content class="flex flex-col gap-2">
								<Progress
									value={item.target > 0
										? Math.min(
												100,
												Math.round((item.progress / item.target) * 100),
											)
										: 0}
								/>
								<div
									class="flex items-center justify-between text-xs font-semibold text-muted-foreground tabular-nums"
								>
									<span>{item.progress} / {item.target}</span>
									{#if item.unlockedAt}
										<span>{formatWibShortDate(item.unlockedAt)}</span>
									{/if}
								</div>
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

		<Tabs.Content value="xp-logs">
			{#if xpLoading && xpLogs.length === 0}
				<Skeleton class="h-64 w-full rounded-2xl" />
			{:else if xpLogs.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconHistory /></Empty.Media>
						<Empty.Title>Belum ada riwayat XP</Empty.Title>
						<Empty.Description>
							Aktivitas check-in, jurnal, tugas, dan misi akan tercatat di sini.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="flex flex-col gap-4">
					<div
						class="overflow-x-auto rounded-2xl border-2 border-border bg-card"
					>
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Sumber</Table.Head>
									<Table.Head>Keterangan</Table.Head>
									<Table.Head>Waktu</Table.Head>
									<Table.Head class="text-right">XP</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each xpLogs as log (log.id)}
									<Table.Row>
										<Table.Cell>
											<Badge variant="outline">{log.sourceType}</Badge>
										</Table.Cell>
										<Table.Cell class="text-sm text-foreground">
											{log.description ?? '—'}
										</Table.Cell>
										<Table.Cell
											class="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
										>
											{formatWibShortDate(log.createdAt)} ·
											{formatWibTime(log.createdAt)}
										</Table.Cell>
										<Table.Cell
											class="text-right font-display font-bold tabular-nums"
										>
											<Badge
												variant={log.amount >= 0 ? 'success' : 'destructive'}
											>
												{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
											</Badge>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>

					{#if xpMeta && xpMeta.totalPages > 1}
						<div class="flex items-center justify-between gap-2">
							<span
								class="text-muted-foreground text-xs font-semibold tabular-nums"
							>
								Halaman {xpMeta.page} dari {xpMeta.totalPages} ({xpMeta.total}
								catatan)
							</span>
							<div class="flex items-center gap-2">
								<Button
									variant="outline"
									size="sm"
									disabled={xpLoading || xpPage <= 1}
									onclick={() => loadXpLogs(xpPage - 1)}
								>
									Sebelumnya
								</Button>
								<Button
									variant="outline"
									size="sm"
									disabled={xpLoading || xpPage >= xpMeta.totalPages}
									onclick={() => loadXpLogs(xpPage + 1)}
								>
									Berikutnya
								</Button>
							</div>
						</div>
					{/if}
				</div>
			{/if}
		</Tabs.Content>
	</Tabs.Root>
</div>
