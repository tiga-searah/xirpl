<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import PodiumCard from '#lib/features/leaderboards/PodiumCard.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';

	const CURRENT_MONTH = 'current';
	const CATEGORIES = [
		{ value: 'xp', label: 'XP', unit: 'XP' },
		{ value: 'journal', label: 'Jurnal', unit: 'poin' },
		{ value: 'assignments', label: 'Tugas', unit: 'selesai' },
		{ value: 'streaks', label: 'Streak', unit: 'hari' },
	] as const;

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
		selectedMonth === CURRENT_MONTH ? 'Bulan ini (Live)' : selectedMonth,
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

	type Category = 'xp' | 'assignments' | 'journal' | 'streaks';

	interface LeaderboardEntry {
		rank: number;
		userId: string;
		username: string;
		displayName: string;
		nis: string | null;
		avatarUrl: string | null;
		score: number;
	}

	interface LeaderboardData {
		periodMonth: string;
		category: Category;
		archived: boolean;
		entries: LeaderboardEntry[];
	}
</script>

<svelte:head>
	<title>Peringkat · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Peringkat"
		title="Papan Peringkat"
		desc="Kompetisi sehat bulanan berdasarkan XP, skor jurnal, tugas selesai, dan streak."
	/>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<Tabs.Root
			value={category}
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
		<div class="flex flex-wrap items-center gap-2">
			<Select.Root
				type="single"
				value={selectedMonth}
				onValueChange={(value) => {
					if (value) selectedMonth = value;
				}}
			>
				<Select.Trigger class="w-44">
					{monthLabel}
				</Select.Trigger>
				<Select.Content>
					<Select.Group>
						<Select.Item value={CURRENT_MONTH} label="Bulan ini (Live)">
							Bulan ini (Live)
						</Select.Item>
						{#each archivedMonths as month (month)}
							<Select.Item value={month} label={month}>
								{month}
							</Select.Item>
						{/each}
					</Select.Group>
				</Select.Content>
			</Select.Root>

			{#if board?.archived}
				<Badge variant="secondary">Arsip {board.periodMonth}</Badge>
			{:else if board}
				<Badge variant="outline">Periode {board.periodMonth}</Badge>
			{/if}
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
		<Skeleton class="h-72 w-full rounded-2xl" />
	{:else if (board?.entries.length ?? 0) === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-12">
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
		<div class="mx-auto flex w-full max-w-3xl flex-col gap-6 pt-10">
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
					/>
				{/each}
			</div>

			{#if selfEntry && selfEntry.rank > 3}
				<div
					class="elevation-1 border-brand/50 bg-brand-soft flex items-center gap-3 rounded-2xl border-2 px-4 py-3 [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]"
				>
					<Badge variant="default">Kamu</Badge>
					<span class="font-display text-base font-bold tabular-nums">
						#{selfEntry.rank}
					</span>
					<span class="truncate text-sm font-semibold">
						{selfEntry.displayName}
					</span>
					<span
						class="font-display ml-auto text-base font-bold text-brand-ink tabular-nums"
					>
						{selfEntry.score} {activeUnit}
					</span>
				</div>
			{/if}

			{#if remainingEntries.length > 0}
				<div class="overflow-x-auto rounded-2xl border-2 border-border bg-card">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head class="w-16 text-center">#</Table.Head>
								<Table.Head>Siswa</Table.Head>
								<Table.Head class="text-right">Skor</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each remainingEntries as entry (entry.userId)}
								<Table.Row
									class={entry.userId === auth.user?.id
										? 'bg-brand-soft/60'
										: undefined}
								>
									<Table.Cell
										class="text-center font-display text-lg font-bold tabular-nums"
									>
										{entry.rank}
									</Table.Cell>
									<Table.Cell>
										<a
											href={`/users/${entry.username}`}
											class="flex items-center gap-3 font-semibold text-foreground hover:text-brand-ink"
										>
											<UserAvatar
												name={entry.displayName}
												src={entry.avatarUrl}
												size="sm"
											/>
											<span class="truncate">{entry.displayName}</span>
											{#if entry.userId === auth.user?.id}
												<Badge variant="default">Kamu</Badge>
											{/if}
										</a>
									</Table.Cell>
									<Table.Cell
										class="text-right font-display text-lg font-bold text-brand-ink tabular-nums"
									>
										{entry.score} {activeUnit}
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
			{/if}
		</div>
	{/if}
</div>
