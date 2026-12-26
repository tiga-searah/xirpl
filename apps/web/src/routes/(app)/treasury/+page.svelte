<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import MonthPicker from '#lib/components/shared/MonthPicker.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import TreasuryDuesMatrix from '#lib/features/treasury/TreasuryDuesMatrix.svelte';
	import TreasuryLedger from '#lib/features/treasury/TreasuryLedger.svelte';
	import TreasuryOverview from '#lib/features/treasury/TreasuryOverview.svelte';

	const currentMonth = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 7);

	let activeTab = $state('dues');
	let duesMonth = $state(currentMonth);
	let duesSearch = $state('');
	let ledgerTypeFilter = $state('all');
	let refreshKey = $state(0);

	function bump() {
		refreshKey += 1;
	}
</script>

<svelte:head>
	<title>Kas Kelas | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Funds"
		title="Kas Kelas"
		desc="Saldo kas, rekap iuran bulanan FIFO, dan catatan transaksi kelas"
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

	<Tabs.Root bind:value={activeTab} class="gap-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<Tabs.List>
				<Tabs.Trigger value="dues">Matriks Kas</Tabs.Trigger>
				<Tabs.Trigger value="ledger">Buku Kas</Tabs.Trigger>
			</Tabs.List>

			{#if activeTab === 'dues'}
				<div
					class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap"
				>
					<MonthPicker
						bind:value={duesMonth}
						ariaLabel="Pilih bulan kas"
						class="w-full sm:w-44"
					/>
					<div class="relative w-full sm:w-64">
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
				</div>
			{:else if activeTab === 'ledger'}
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
			{/if}
		</div>

		<Tabs.Content value="dues">
			<TreasuryDuesMatrix
				{refreshKey}
				month={duesMonth}
				search={duesSearch}
				onUpdated={bump}
			/>
		</Tabs.Content>

		<Tabs.Content value="ledger">
			<TreasuryLedger
				{refreshKey}
				typeFilter={ledgerTypeFilter}
				onUpdated={bump}
			/>
		</Tabs.Content>
	</Tabs.Root>
</div>
