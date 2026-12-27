<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import TreasuryLedger from '#lib/features/treasury/TreasuryLedger.svelte';

	let ledgerTypeFilter = $state('all');
	let refreshKey = $state(0);

	function bump() {
		refreshKey += 1;
	}
</script>

<svelte:head>
	<title>Buku Kas | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Funds"
		title="Buku Kas"
		desc="Riwayat pemasukan dan pengeluaran kas kelas per bulan"
	>
		<XiRplMascot
			pose="rich"
			tool="wallet"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<ToggleGroup.Root
			type="single"
			value={ledgerTypeFilter}
			onValueChange={(value) => {
				if (value) ledgerTypeFilter = value;
			}}
			variant="outline"
			size="sm"
			spacing={1}
			class="w-full justify-center sm:w-auto"
		>
			<ToggleGroup.Item value="all">Semua</ToggleGroup.Item>
			<ToggleGroup.Item value="income">Pemasukan</ToggleGroup.Item>
			<ToggleGroup.Item value="expense">Pengeluaran</ToggleGroup.Item>
		</ToggleGroup.Root>

		<Button
			variant="outline"
			size="sm"
			href="/api/treasury/export"
			target="_blank"
			rel="noreferrer"
			class="w-full sm:w-auto"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</div>

	<TreasuryLedger {refreshKey} typeFilter={ledgerTypeFilter} onUpdated={bump} />
</div>
