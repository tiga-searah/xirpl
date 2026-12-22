<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import TreasuryDuesMatrix from '#lib/features/treasury/TreasuryDuesMatrix.svelte';
	import TreasuryLedger from '#lib/features/treasury/TreasuryLedger.svelte';
	import TreasuryOverview from '#lib/features/treasury/TreasuryOverview.svelte';

	let activeTab = $state('dues');
	let refreshKey = $state(0);

	function bump() {
		refreshKey += 1;
	}
</script>

<svelte:head>
	<title>Kas Kelas · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Kas"
		title="Kas Kelas XI RPL"
		desc="Transparansi pemasukan, pengeluaran, iuran mingguan FIFO, dan saldo lebih siswa."
	>
		<Button
			variant="outline"
			href="/api/treasury/export"
			target="_blank"
			rel="noreferrer"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</PageHero>

	<TreasuryOverview {refreshKey} onUpdated={bump} />

	<Tabs.Root bind:value={activeTab} class="gap-6">
		<Tabs.List>
			<Tabs.Trigger value="dues">Matriks Kas</Tabs.Trigger>
			<Tabs.Trigger value="ledger">Buku Kas</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="dues">
			<TreasuryDuesMatrix {refreshKey} onUpdated={bump} />
		</Tabs.Content>

		<Tabs.Content value="ledger">
			<TreasuryLedger {refreshKey} onUpdated={bump} />
		</Tabs.Content>
	</Tabs.Root>
</div>
