<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { groupAchievementsByFamily } from '#lib/features/profile/achievement-groups.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	const auth = getAuthContext();
	let isStudent = $derived(auth.user?.role === 'student');
	let activeTab = $state<'quests' | 'achievements' | 'badges' | 'xp-logs'>(
		'quests',
	);

	$effect(() => {
		if (
			!auth.loading &&
			auth.user &&
			auth.user.role !== 'student' &&
			activeTab === 'quests'
		) {
			activeTab = 'badges';
		}
	});

	let quests = $state<QuestItem[]>([]);
	let badges = $state<BadgeItem[]>([]);
	let achievements = $state<AchievementItem[]>([]);
	let xpLogs = $state<XpLogItem[]>([]);
	let xpMeta = $state<XpLogMeta | null>(null);
	let xpPage = $state(1);
	let loading = $state(true);
	let xpLoading = $state(false);
	let error = $state<string | null>(null);

	function calcPercent(progress: number, target: number): number {
		return target > 0
			? Math.min(100, Math.round((progress / target) * 100))
			: 0;
	}

	let achievementGroups = $derived(groupAchievementsByFamily(achievements));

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

	type QuestItem = Treaty.Data<
		typeof api.gamification.quests.get
	>['data'][number];
	type BadgeItem = Treaty.Data<
		typeof api.gamification.badges.get
	>['data'][number];
	type AchievementItem = Treaty.Data<
		typeof api.gamification.achievements.get
	>['data'][number];
	type XpLogsResponse = Treaty.Data<
		(typeof api.gamification)['xp-logs']['get']
	>;
	type XpLogItem = XpLogsResponse['data'][number];
	type XpLogMeta = XpLogsResponse['meta'];
</script>

<svelte:head>
	<title>Misi & Pencapaian | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Progress"
		title="Misi, Lencana & Pencapaian"
		desc="Misi harian dan mingguan, lencana, pencapaian, dan riwayat XP"
	>
		<XiRplMascot
			pose="proud"
			tool="target"
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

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

	<Tabs.Root bind:value={activeTab} class="anim-enter gap-6">
		<div class="no-scrollbar w-full overflow-x-auto">
			<Tabs.List>
				{#if isStudent}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Tabs.Trigger {...props} value="quests" aria-label="Misi">
									<IconTarget data-icon="inline-start" stroke={2} />
									<span class="hidden sm:inline">Misi</span>
								</Tabs.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Misi</Tooltip.Content>
					</Tooltip.Root>
				{/if}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger
								{...props}
								value="achievements"
								aria-label="Pencapaian"
							>
								<IconTrophy data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Pencapaian</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Pencapaian</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger {...props} value="badges" aria-label="Lencana">
								<IconAward data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Lencana</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Lencana</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger {...props} value="xp-logs" aria-label="Log XP">
								<IconHistory data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Log XP</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Log XP</Tooltip.Content>
				</Tooltip.Root>
			</Tabs.List>
		</div>

		<Tabs.Content value="quests">
			{#if loading && quests.length === 0}
				<div class="divide-y divide-border border-y border-border">
					<Skeleton class="h-20 w-full rounded-none" />
					<Skeleton class="h-20 w-full rounded-none" />
					<Skeleton class="h-20 w-full rounded-none" />
				</div>
			{:else if quests.length === 0}
				<Empty.Root
					class="rounded-2xl border border-dashed border-border py-12"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconTarget /></Empty.Media>
						<Empty.Title>Belum ada misi aktif</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="border-y border-border">
					<ul class="divide-y divide-border">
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
										<div
											class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
										>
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

								<div
									class="flex shrink-0 flex-col gap-1.5 pl-8 sm:w-52 sm:pl-0"
								>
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
		</Tabs.Content>

		<Tabs.Content value="achievements">
			{#if loading && achievementGroups.length === 0}
				<div class="divide-y divide-border border-y border-border">
					<Skeleton class="h-24 w-full rounded-none" />
					<Skeleton class="h-24 w-full rounded-none" />
					<Skeleton class="h-24 w-full rounded-none" />
				</div>
			{:else if achievementGroups.length === 0}
				<Empty.Root
					class="rounded-2xl border border-dashed border-border py-12"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconTrophy /></Empty.Media>
						<Empty.Title>Belum ada pencapaian</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="border-y border-border">
					<ul class="divide-y divide-border">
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

								<div
									class="flex shrink-0 flex-col gap-1.5 pl-18 sm:w-56 sm:pl-0"
								>
									<p
										class="text-xs font-medium text-foreground/80 sm:text-right"
									>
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
		</Tabs.Content>

		<Tabs.Content value="badges">
			{#if loading && badges.length === 0}
				<div class="grid gap-4 sm:grid-cols-2">
					<Skeleton class="h-20 w-full rounded-2xl" />
					<Skeleton class="h-20 w-full rounded-2xl" />
					<Skeleton class="h-20 w-full rounded-2xl" />
				</div>
			{:else if badges.length === 0}
				<Empty.Root
					class="rounded-2xl border border-dashed border-border py-12"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconAward /></Empty.Media>
						<Empty.Title>Belum ada lencana</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="border-y border-border">
					<ul class="sm:grid sm:grid-cols-2">
						{#each badges as badge (badge.slug)}
							<li
								class={badge.awarded
									? 'flex items-start justify-between gap-3 border-b border-border px-5 py-4 transition-colors hover:bg-muted/35 sm:odd:border-r sm:odd:sm:odd:border-border'
									: 'flex items-start justify-between gap-3 border-b border-border px-5 py-4 opacity-70 transition-colors hover:bg-muted/30 sm:odd:border-r sm:odd:sm:odd:border-border'}
							>
								<div class="flex min-w-0 items-start gap-3">
									<CatalogBadge
										slug={badge.slug}
										category={badge.category}
										locked={!badge.awarded}
										class="size-11 shrink-0"
									/>
									<div class="min-w-0">
										<div
											class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
										>
											<h3 class="font-display text-base font-semibold">
												{badge.name}
											</h3>
											<span
												class="text-muted-foreground text-xs font-medium capitalize"
											>
												{badge.category}
											</span>
										</div>
										<p class="text-muted-foreground mt-0.5 text-sm">
											{badge.description}
										</p>
									</div>
								</div>
								<span
									class={badge.awarded
										? 'shrink-0 text-xs font-semibold text-success-ink tabular-nums'
										: 'text-muted-foreground shrink-0 text-xs font-medium'}
								>
									{badge.awarded ? `×${badge.awardCount}` : 'Terkunci'}
								</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="xp-logs">
			{#if xpLoading && xpLogs.length === 0}
				<Skeleton class="h-64 w-full rounded-2xl" />
			{:else if xpLogs.length === 0}
				<Empty.Root
					class="rounded-2xl border border-dashed border-border py-12"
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
				<div class="anim-enter flex flex-col gap-4">
					<Table.Root>
						<Table.Header>
							<Table.Row class="border-dashed hover:bg-transparent">
								<Table.Head>Sumber</Table.Head>
								<Table.Head>Keterangan</Table.Head>
								<Table.Head>Waktu</Table.Head>
								<Table.Head class="text-right">XP</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each xpLogs as log (log.id)}
								<Table.Row class="border-dashed">
									<Table.Cell class="text-muted-foreground text-xs font-medium">
										{log.sourceType}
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
										class={log.amount >= 0
											? 'text-right font-display text-sm font-semibold text-success-ink tabular-nums'
											: 'text-right font-display text-sm font-semibold text-destructive tabular-nums'}
									>
										{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>

					{#if xpMeta && xpMeta.totalPages > 1}
						<div class="flex flex-wrap items-center justify-between gap-2">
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
