<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import PodiumCard from '#lib/features/leaderboards/PodiumCard.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';

	const CURRENT_MONTH = 'current';
	const CATEGORIES = [
		{ value: 'xp', label: 'XP', unit: 'XP' },
		{ value: 'journal', label: 'Jurnal', unit: 'poin' },
		{ value: 'assignments', label: 'Tugas', unit: 'selesai' },
		{ value: 'streaks', label: 'Streak', unit: 'hari' },
	] as const;

	const MONTH_NAMES = [
		'Januari',
		'Februari',
		'Maret',
		'April',
		'Mei',
		'Juni',
		'Juli',
		'Agustus',
		'September',
		'Oktober',
		'November',
		'Desember',
	] as const;

	function formatMonthLabel(value: string): string {
		if (value === CURRENT_MONTH) return 'Bulan ini';
		const match = /^(\d{4})-(\d{2})$/.exec(value);
		if (!match) return value;
		const year = match[1];
		const monthIndex = Number(match[2]) - 1;
		const name = MONTH_NAMES[monthIndex];
		return name ? `${name} ${year}` : value;
	}

	const auth = getAuthContext();

	let category = $state<Category>('xp');
	let selectedMonth = $state(CURRENT_MONTH);
	let archivedMonths = $state<string[]>([]);
	let board = $state<LeaderboardData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let activeUnit = $derived(
		CATEGORIES.find((item) => item.value === category)?.unit ?? '',
	);
	let monthLabel = $derived(
		selectedMonth === CURRENT_MONTH && board
			? formatMonthLabel(board.periodMonth)
			: formatMonthLabel(selectedMonth),
	);
	let topEntries = $derived(board?.entries.slice(0, 3) ?? []);
	let remainingEntries = $derived(
		board?.entries.filter((entry) => entry.rank > 3) ?? [],
	);
	let selfEntry = $derived(
		board?.entries.find((entry) => entry.userId === auth.user?.id) ?? null,
	);

	async function loadMonths() {
		try {
			const result = unwrapApi(await api.leaderboards.months.get());
			archivedMonths = result.data;
		} catch {
			archivedMonths = [];
		}
	}

	async function load(cat: Category, month: string) {
		loading = true;
		error = null;
		try {
			const response =
				month === CURRENT_MONTH
					? await api.leaderboards.get({ query: { category: cat } })
					: await api.leaderboards({ month }).get({ query: { category: cat } });
			board = unwrapApi(response).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Peringkat belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadMonths();
	});

	$effect(() => {
		void load(category, selectedMonth);
	});

	type LeaderboardData = Treaty.Data<typeof api.leaderboards.get>['data'];
	type Category = LeaderboardData['category'];
</script>

<svelte:head>
	<title>Peringkat | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Leaderboard"
		title="Papan Peringkat"
		desc="Peringkat bulanan berdasarkan XP, skor jurnal, tugas selesai, dan streak"
	/>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<Tabs.Root
			value={category}
			class="w-full sm:w-auto"
			onValueChange={(value) => {
				if (value) category = value as Category;
			}}
		>
			<Tabs.List>
				{#each CATEGORIES as cat (cat.value)}
					<Tabs.Trigger value={cat.value}>{cat.label}</Tabs.Trigger>
				{/each}
			</Tabs.List>
		</Tabs.Root>

		<div class="flex w-full items-center justify-center gap-1.5 sm:w-auto">
			<Button
				size="icon"
				variant="outline"
				aria-label="Bulan sebelumnya"
				class="size-9 rounded-xl"
				disabled={[CURRENT_MONTH, ...archivedMonths].indexOf(selectedMonth) >=
					archivedMonths.length}
				onclick={() => {
					const opts = [CURRENT_MONTH, ...archivedMonths];
					const idx = opts.indexOf(selectedMonth);
					const next = opts[idx + 1];
					if (next) selectedMonth = next;
				}}
			>
				<IconChevronLeft class="size-4" />
			</Button>
			{#key selectedMonth}
				<span
					aria-live="polite"
					class="month-pill-enter min-w-34 px-2 text-center text-sm font-semibold whitespace-nowrap text-foreground tabular-nums"
				>
					{#if board?.archived}
						Arsip {monthLabel}
					{:else}
						{monthLabel}
					{/if}
				</span>
			{/key}
			<Button
				size="icon"
				variant="outline"
				aria-label="Bulan berikutnya"
				class="size-9 rounded-xl"
				disabled={[CURRENT_MONTH, ...archivedMonths].indexOf(selectedMonth) <=
					0}
				onclick={() => {
					const opts = [CURRENT_MONTH, ...archivedMonths];
					const idx = opts.indexOf(selectedMonth);
					const prev = opts[idx - 1];
					if (prev) selectedMonth = prev;
				}}
			>
				<IconChevronRight class="size-4" />
			</Button>
		</div>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => load(category, selectedMonth)}
				>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !board}
		<div
			class="mx-auto w-full max-w-3xl pt-14 sm:pt-12"
			role="status"
			aria-label="Memuat papan peringkat"
		>
			<div class="grid gap-4 sm:grid-cols-3 sm:items-end">
				<Skeleton class="order-2 h-54 rounded-3xl sm:order-1" />
				<Skeleton class="order-1 h-64 rounded-3xl sm:order-2" />
				<Skeleton class="order-3 h-48 rounded-3xl sm:order-3" />
			</div>
			<Skeleton class="mt-6 h-14 rounded-2xl" />
			<div class="mt-4 space-y-2">
				{#each [1, 2, 3, 4] as i (i)}
					<Skeleton class="h-13 rounded-2xl" />
				{/each}
			</div>
		</div>
	{:else if (board?.entries.length ?? 0) === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
			<Empty.Header>
				<XiRplMascot pose="happy" size={160} class="h-auto w-full max-w-44" />
				<Empty.Title>Belum ada peringkat</Empty.Title>
				<Empty.Description>
					Mulai check-in, isi jurnal, dan selesaikan tugas untuk masuk
					peringkat.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else if board}
		<div class="mx-auto flex w-full max-w-3xl flex-col gap-6 pt-14 sm:pt-12">
			<div class="grid gap-4 sm:grid-cols-3 sm:items-end">
				{#each topEntries as entry (entry.userId)}
					<PodiumCard
						rank={entry.rank}
						username={entry.username}
						displayName={entry.displayName}
						avatarUrl={entry.avatarUrl}
						score={entry.score}
						unit={activeUnit}
						isSelf={entry.userId === auth.user?.id}
						showStreakIcon={category === 'streaks'}
						showXpIcon={category === 'xp'}
					/>
				{/each}
			</div>

			{#if selfEntry && selfEntry.rank > 3}
				<a
					href="#peringkatmu"
					aria-label={`Lihat peringkatmu, peringkat ${selfEntry.rank}`}
					class="self-banner-enter elevation-2 flex items-center gap-3 rounded-xl border-brand/35 bg-brand-soft/50 px-4 py-3 [--duo-depth:3px] [--ledge-color:color-mix(in_srgb,var(--brand)_30%,var(--ledge))] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
				>
					<Badge variant="default">Kamu</Badge>
					<span class="text-sm font-semibold tabular-nums text-foreground">
						#{selfEntry.rank}
					</span>
					<span class="truncate text-sm font-semibold text-foreground">
						{selfEntry.displayName}
					</span>
					<span
						class="ml-auto inline-flex items-center gap-1 text-sm font-semibold tabular-nums text-foreground"
					>
						{#if category === 'streaks'}
							<StreakIcon class="size-4 shrink-0" />
						{:else if category === 'xp'}
							<XpIcon class="size-4 shrink-0" />
						{/if}
						{selfEntry.score}
						<span class="text-muted-foreground text-xs font-medium">
							{activeUnit}
						</span>
					</span>
				</a>
			{/if}

			{#if remainingEntries.length > 0}
				<section
					class="elevation-1 overflow-hidden rounded-2xl border-border bg-card"
				>
					<ul class="divide-y divide-dashed divide-border">
						{#each remainingEntries as entry (entry.userId)}
							<li
								id={entry.userId === auth.user?.id ? 'peringkatmu' : undefined}
								class={entry.userId === auth.user?.id
									? 'scroll-mt-20'
									: undefined}
							>
								<a
									href={`/users/${entry.username}`}
									class={cn(
										'flex items-center gap-3 px-4 py-3 transition-colors sm:px-5',
										entry.userId === auth.user?.id
											? 'bg-brand-soft/45 hover:bg-brand-soft/60'
											: 'hover:bg-muted/40',
									)}
								>
									<span
										class="text-muted-foreground w-8 shrink-0 text-center text-sm font-semibold tabular-nums"
									>
										{entry.rank}
									</span>
									<UserAvatar
										name={entry.displayName}
										src={entry.avatarUrl}
										size="sm"
									/>
									<span
										class="min-w-0 truncate text-sm font-semibold text-foreground"
									>
										{entry.displayName}
									</span>
									{#if entry.userId === auth.user?.id}
										<Badge variant="default" class="shrink-0">Kamu</Badge>
									{/if}
									<span
										class="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums text-foreground"
									>
										{#if category === 'streaks'}
											<StreakIcon class="size-4 shrink-0" />
										{:else if category === 'xp'}
											<XpIcon class="size-4 shrink-0" />
										{/if}
										{entry.score}
										<span class="text-muted-foreground text-xs font-medium">
											{activeUnit}
										</span>
									</span>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>
	{/if}
</div>

<style>
	@keyframes month-pill-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes self-banner-in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.month-pill-enter {
		animation: month-pill-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.self-banner-enter {
		animation: self-banner-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
	}
</style>
