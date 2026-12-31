<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { API_BASE_URL, api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import MonthPicker from '#lib/components/shared/MonthPicker.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import TreasuryDuesMatrix from '#lib/features/treasury/TreasuryDuesMatrix.svelte';
	import type {
		TreasurySummary,
		TreasuryTransaction,
	} from '#lib/features/treasury/types.js';
	import { formatRupiah } from '#lib/utils/format.js';

	const currentMonth = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 7);

	let duesMonth = $state(currentMonth);
	let duesSearch = $state('');
	let refreshKey = $state(0);
	let summary = $state<TreasurySummary | null>(null);
	let monthIncome = $state(0);
	let statsLoading = $state(true);

	async function loadStats(month: string) {
		statsLoading = true;
		try {
			const [sumRes, txRes] = await Promise.all([
				api.treasury.summary.get(),
				api.treasury.transactions.get({
					query: { page: 1, limit: 100, type: 'income' },
				}),
			]);
			summary = unwrapApi(sumRes).data as TreasurySummary;
			const txs = unwrapApi(txRes).data as TreasuryTransaction[];
			monthIncome = txs
				.filter((tx) => {
					const raw = tx.transactionDate as Date | string;
					const key =
						typeof raw === 'string'
							? raw.slice(0, 7)
							: new Date(raw.getTime() + 7 * 60 * 60 * 1000)
									.toISOString()
									.slice(0, 7);
					return key === month;
				})
				.reduce((sum, tx) => sum + tx.amount, 0);
		} catch {
			// Matrix component surfaces its own API errors.
		} finally {
			statsLoading = false;
		}
	}

	function bump() {
		refreshKey += 1;
	}

	$effect(() => {
		void refreshKey;
		void loadStats(duesMonth);
	});
</script>

<Seo
	title="Matriks Kas"
	description="Pantauan status lunas dan cicilan iuran mingguan seluruh siswa XI RPL."
	noindex
/>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Funds"
		title="Matriks Kas"
		desc="Status iuran mingguan seluruh siswa"
	>
		{#snippet actions()}
			<Button
				variant="outline"
				size="icon"
				href={`${API_BASE_URL}/treasury/export`}
				target="_blank"
				rel="noreferrer"
				aria-label="Unduh XLSX"
				title="Unduh XLSX"
			>
				<IconDownload />
			</Button>
		{/snippet}
		<XiRplMascot
			pose="rich"
			tool="wallet"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if statsLoading && !summary}
		<div class="grid gap-4 sm:grid-cols-2">
			<Skeleton class="h-24 w-full rounded-2xl" />
			<Skeleton class="h-24 w-full rounded-2xl" />
		</div>
	{:else if summary}
		<div class="grid gap-4 sm:grid-cols-2">
			<Card.Root class="border-border px-5 py-4">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<p class="text-muted-foreground text-xs font-medium">
							Total Pemasukan Bulan Ini
						</p>
						<p
							class="font-display mt-1 truncate text-2xl font-semibold text-success-ink tabular-nums"
						>
							{formatRupiah(monthIncome)}
						</p>
					</div>
					<span
						class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success-ink"
						aria-hidden="true"
					>
						<IconArrowDownLeft class="size-5" stroke={2} />
					</span>
				</div>
			</Card.Root>

			<Card.Root class="border-border px-5 py-4">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<p class="text-muted-foreground text-xs font-medium">
							Iuran Mingguan
						</p>
						<p
							class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
						>
							{formatRupiah(summary.weeklyFee)}
						</p>
					</div>
					<span
						class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
						aria-hidden="true"
					>
						<IconCoins class="size-5" stroke={2} />
					</span>
				</div>
			</Card.Root>
		</div>
	{/if}

	<div class="flex flex-wrap items-center gap-2 sm:flex-nowrap">
		<MonthPicker
			bind:value={duesMonth}
			ariaLabel="Pilih bulan kas"
			class="w-44 shrink-0"
		/>
		<div class="relative min-w-40 flex-1 sm:w-64 sm:flex-none">
			<IconSearch
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				type="search"
				bind:value={duesSearch}
				placeholder="Cari nama siswa..."
				class="h-10 rounded-xl pl-9 pr-9"
			/>
			{#if duesSearch}
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					onclick={() => (duesSearch = '')}
					class="absolute top-1/2 right-1 size-8 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
					aria-label="Hapus pencarian"
				>
					<IconX class="size-4" />
				</Button>
			{/if}
		</div>
		<Button
			variant="outline"
			href={`${API_BASE_URL}/treasury/export`}
			target="_blank"
			rel="noreferrer"
			class="hidden sm:ml-auto sm:inline-flex"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</div>

	<TreasuryDuesMatrix
		{refreshKey}
		month={duesMonth}
		search={duesSearch}
		onUpdated={bump}
	/>
</div>
