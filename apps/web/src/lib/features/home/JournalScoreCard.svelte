<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		getMonthRange,
		parseYearMonth,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import type { UserJournalSummary } from '#lib/features/journals/types.js';
	import type { JournalTodayData } from './types.js';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	let data = $state.raw<JournalTodayData | null>(null);
	let summary = $state.raw<UserJournalSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let modules = $derived(
		data
			? [
					{ label: 'Hadir', score: data.breakdown.checkin },
					{ label: 'Ibadah', score: data.breakdown.worship },
					{ label: 'Olahraga', score: data.breakdown.exercise },
					{ label: 'Belajar', score: data.breakdown.study },
				]
			: [],
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const { year, month } = parseYearMonth(toWibDateString());
			const [todayRes, summaryRes] = await Promise.all([
				api.journals.today.get(),
				api
					.users({ id: 'me' })
					.journals.summary.get({ query: getMonthRange(year, month) }),
			]);
			data = unwrapApi(todayRes).data as JournalTodayData;
			summary = unwrapApi(summaryRes).data as UserJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Skor jurnal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		refreshKey;
		void load();
	});
</script>

<Card.Root class="flex h-full flex-col justify-between gap-3 py-4">
	<Card.Header class="gap-3 px-5">
		<div class="flex items-center justify-between gap-4">
			<div class="flex min-w-0 flex-col gap-0.5">
				<Card.Title class="font-display text-lg font-semibold">
					Jurnal hari ini
				</Card.Title>
				{#if error}
					<Card.Description class="text-xs">{error}</Card.Description>
				{/if}
			</div>

			{#if loading}
				<Skeleton class="h-7 w-16 rounded-lg" />
			{:else if data}
				<p class="shrink-0 text-right tabular-nums">
					<span class="font-display text-2xl font-semibold text-foreground">
						{data.totalPoints}
					</span>
					<span class="text-muted-foreground text-xs font-medium">/ 100</span>
				</p>
			{/if}
		</div>

		{#if loading}
			<Skeleton class="h-3 w-full rounded-full" />
			<div class="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 sm:gap-2">
				{#each [0, 1, 2, 3] as i (i)}
					<Skeleton class="h-8 w-full rounded-lg" />
				{/each}
			</div>
		{:else if data}
			<Progress value={Math.min(100, data.totalPoints)} max={100} class="h-3" />
			<dl class="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 sm:gap-2">
				{#each modules as mod (mod.label)}
					<div class="flex items-baseline gap-1.5">
						<dt class="text-muted-foreground text-xs">{mod.label}</dt>
						<dd
							class="font-display text-sm font-semibold text-foreground tabular-nums"
						>
							{mod.score}
						</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</Card.Header>

	<Card.Footer
		class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pt-3 pb-4"
	>
		{#if error}
			<span class="text-muted-foreground text-xs">Gagal memuat ringkasan</span>
			<Button variant="outline" size="sm" onclick={() => void load()}>
				Coba lagi
			</Button>
		{:else}
			<div
				class="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums"
			>
				{#if summary}
					<span class="inline-flex items-center gap-1">
						Bulan ini
						<strong class="font-semibold text-foreground">
							{summary.totalScore} poin
						</strong>
						<InfoHint
							label="Total poin bulan ini"
							text="Total akumulasi seluruh poin yang kamu kumpulkan di bulan ini. Maksimal 100 poin per hari."
						/>
					</span>
					<span aria-hidden="true" class="text-border">•</span>
					<span class="inline-flex items-center gap-1">
						Rata-rata
						<strong class="font-semibold text-foreground">
							{summary.averageScore}%
						</strong>
						<InfoHint
							label="Rata-rata harian"
							text="Rata-rata ketuntasan per hari di bulan ini. Hari sempurna bernilai 100% (100 poin)."
						/>
					</span>
				{/if}
			</div>
			<Button
				variant="ghost"
				size="icon-sm"
				href="/journals/habit"
				aria-label="Isi jurnal"
				class="group/arrow shrink-0 hover:bg-transparent active:bg-transparent dark:hover:bg-transparent"
			>
				<IconArrowRight
					stroke={2.25}
					class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
				/>
			</Button>
		{/if}
	</Card.Footer>
</Card.Root>
