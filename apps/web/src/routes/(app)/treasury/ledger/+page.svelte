<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import { API_BASE_URL } from '#lib/api/client.js';
	import DateRangeFilterPill from '#lib/components/shared/DateRangeFilterPill.svelte';
	import FilterClearButton from '#lib/components/shared/FilterClearButton.svelte';
	import FilterPill, {
		type FilterPillOption,
	} from '#lib/components/shared/FilterPill.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import TreasuryLedger from '#lib/features/treasury/TreasuryLedger.svelte';

	const TYPE_OPTIONS: readonly FilterPillOption[] = [
		{ value: 'all', label: 'Semua jenis' },
		{ value: 'income', label: 'Pemasukan' },
		{ value: 'expense', label: 'Pengeluaran' },
	];

	const SOURCE_OPTIONS: readonly FilterPillOption[] = [
		{ value: 'all', label: 'Semua sumber' },
		{ value: 'dues', label: 'Dari Kas' },
		{ value: 'external', label: 'Dari Luar' },
	];

	let datePreset = $state('all');
	let fromDate = $state('');
	let toDate = $state('');
	let typeFilter = $state('all');
	let sourceFilter = $state('all');
	let refreshKey = $state(0);

	let hasActiveFilters = $derived(
		datePreset !== 'all' ||
			Boolean(fromDate || toDate) ||
			typeFilter !== 'all' ||
			sourceFilter !== 'all',
	);

	function resetFilters() {
		datePreset = 'all';
		fromDate = '';
		toDate = '';
		typeFilter = 'all';
		sourceFilter = 'all';
	}

	function bump() {
		refreshKey += 1;
	}
</script>

<Seo
	title="Buku Kas"
	description="Riwayat pemasukan dan pengeluaran kas kelas XI RPL per bulan."
	noindex
/>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Funds"
		title="Buku Kas"
		desc="Riwayat pemasukan dan pengeluaran kas kelas per bulan"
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

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			{#if hasActiveFilters}
				<FilterClearButton onclick={resetFilters} />
			{/if}
			<DateRangeFilterPill
				label="Tanggal"
				bind:preset={datePreset}
				bind:from={fromDate}
				bind:to={toDate}
			/>
			<FilterPill
				label="Jenis"
				options={TYPE_OPTIONS}
				bind:value={typeFilter}
				onChange={(next) => {
					if (next === 'expense') sourceFilter = 'all';
				}}
			/>
			<FilterPill
				label="Sumber"
				options={SOURCE_OPTIONS}
				bind:value={sourceFilter}
				disabled={typeFilter === 'expense'}
			/>
		</div>

		<Button
			variant="outline"
			href={`${API_BASE_URL}/treasury/export`}
			target="_blank"
			rel="noreferrer"
			class="hidden sm:inline-flex"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</div>

	<TreasuryLedger
		{refreshKey}
		{typeFilter}
		incomeSourceFilter={sourceFilter}
		fromDate={fromDate || undefined}
		toDate={toDate || undefined}
		onUpdated={bump}
	/>
</div>
