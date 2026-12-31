<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import { onMount } from 'svelte';
	import { API_BASE_URL, api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import TransactionDetailDialog from '#lib/features/treasury/TransactionDetailDialog.svelte';
	import TreasuryDebtorsList, {
		type DebtorRow,
	} from '#lib/features/treasury/TreasuryDebtorsList.svelte';
	import TreasuryHeroSection from '#lib/features/treasury/TreasuryHeroSection.svelte';
	import TreasuryQuickLinks from '#lib/features/treasury/TreasuryQuickLinks.svelte';
	import TreasuryRecentList from '#lib/features/treasury/TreasuryRecentList.svelte';
	import TreasurySettingsDialog from '#lib/features/treasury/TreasurySettingsDialog.svelte';
	import type {
		TreasuryDuesMatrix,
		TreasurySummary,
		TreasuryTransaction,
	} from '#lib/features/treasury/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	const currentMonth = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 7);

	const auth = getAuthContext();

	let summary = $state<TreasurySummary | null>(null);
	let summaryLoading = $state(true);
	let summaryError = $state<string | null>(null);

	let allRecentTx = $state<TreasuryTransaction[]>([]);
	let txLoading = $state(true);
	let txError = $state<string | null>(null);
	let recentTx = $derived(allRecentTx.slice(0, 5));

	let debtors = $state<DebtorRow[]>([]);
	let debtorsLoading = $state(true);
	let debtorsError = $state<string | null>(null);

	let selectedTx = $state<TreasuryTransaction | null>(null);
	let settingsOpen = $state(false);

	let canUpdateSettings = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'treasury.update'),
	);

	async function loadSummary() {
		summaryLoading = true;
		summaryError = null;
		try {
			const res = await api.treasury.summary.get();
			summary = unwrapApi(res).data as TreasurySummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			summaryError =
				err instanceof ApiError
					? err.message
					: 'Ringkasan kas belum bisa dimuat.';
		} finally {
			summaryLoading = false;
		}
	}

	async function loadTransactions() {
		txLoading = true;
		txError = null;
		try {
			const res = await api.treasury.transactions.get({
				query: { page: 1, limit: 100 },
			});
			allRecentTx = unwrapApi(res).data as TreasuryTransaction[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			txError =
				err instanceof ApiError
					? err.message
					: 'Riwayat transaksi belum bisa dimuat.';
		} finally {
			txLoading = false;
		}
	}

	async function loadDebtors() {
		debtorsLoading = true;
		debtorsError = null;
		try {
			const res = await api.treasury.dues.get({
				query: { month: currentMonth },
			});
			const matrix = unwrapApi(res).data as TreasuryDuesMatrix;
			debtors = matrix.students
				.filter((student) => student.totalOwed > 0)
				.map((student) => ({
					id: student.user.id,
					username: student.user.username,
					displayName: student.user.displayName,
					avatarUrl: student.user.avatarUrl,
					unpaidWeeks: student.unpaidWeeks,
					totalOwed: student.totalOwed,
				}))
				.sort((a, b) => b.totalOwed - a.totalOwed);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			debtorsError =
				err instanceof ApiError
					? err.message
					: 'Daftar tunggakan belum bisa dimuat.';
		} finally {
			debtorsLoading = false;
		}
	}

	function loadAll() {
		void loadSummary();
		void loadTransactions();
		void loadDebtors();
	}

	onMount(() => {
		loadAll();
	});
</script>

<Seo
	title="Kas Kelas"
	description="Saldo kelas, riwayat transaksi, dan pantauan tunggakan kas XI RPL."
	noindex
/>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Funds"
		title="Kas Kelas"
		desc="Saldo kelas, riwayat transaksi, dan pantauan tunggakan"
	>
		{#snippet actions()}
			{#if canUpdateSettings && summary}
				<Button
					variant="outline"
					size="icon"
					onclick={() => (settingsOpen = true)}
					aria-label="Atur Kas"
					title="Atur Kas"
				>
					<IconSettings />
				</Button>
			{/if}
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

	<div class="hidden flex-wrap items-center justify-end gap-2 sm:flex">
		{#if canUpdateSettings && summary}
			<Button variant="outline" onclick={() => (settingsOpen = true)}>
				<IconSettings data-icon="inline-start" />
				Atur Kas
			</Button>
		{/if}
		<Button
			variant="outline"
			href={`${API_BASE_URL}/treasury/export`}
			target="_blank"
			rel="noreferrer"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</div>

	<TreasuryHeroSection
		{summary}
		transactions={allRecentTx}
		loading={summaryLoading}
		error={summaryError}
		onRetry={() => void loadSummary()}
	/>

	<TreasuryQuickLinks />

	<section class="grid gap-6 lg:grid-cols-2">
		<TreasuryRecentList
			transactions={recentTx}
			loading={txLoading}
			error={txError}
			onRetry={() => void loadTransactions()}
			onSelect={(tx) => (selectedTx = tx)}
		/>
		<TreasuryDebtorsList
			{debtors}
			loading={debtorsLoading}
			error={debtorsError}
			onRetry={() => void loadDebtors()}
		/>
	</section>
</div>

<TreasurySettingsDialog bind:open={settingsOpen} {summary} onSaved={loadAll} />

<TransactionDetailDialog bind:transaction={selectedTx} />
