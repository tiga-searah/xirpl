<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconGridDots from '@tabler/icons-svelte-runes/icons/grid-dots';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import BalanceTrendChart, {
		type BalancePoint,
	} from '#lib/features/treasury/BalanceTrendChart.svelte';
	import TransactionDetailDialog from '#lib/features/treasury/TransactionDetailDialog.svelte';
	import type {
		DayOfWeek,
		TreasuryDuesMatrix,
		TreasurySummary,
		TreasuryTransaction,
	} from '#lib/features/treasury/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah, formatWibShortDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	const DAY_OPTIONS: { value: DayOfWeek; label: string }[] = [
		{ value: 'monday', label: 'Senin' },
		{ value: 'tuesday', label: 'Selasa' },
		{ value: 'wednesday', label: 'Rabu' },
		{ value: 'thursday', label: 'Kamis' },
		{ value: 'friday', label: 'Jumat' },
		{ value: 'saturday', label: 'Sabtu' },
		{ value: 'sunday', label: 'Minggu' },
	];

	const currentMonth = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 7);

	const auth = getAuthContext();

	const RANGE_OPTIONS = [
		{ id: '7d', label: '7H', days: 7 },
		{ id: '30d', label: '30H', days: 30 },
		{ id: '90d', label: '90H', days: 90 },
		{ id: 'all', label: 'Semua', days: null },
	] as const;

	type RangeId = (typeof RANGE_OPTIONS)[number]['id'];

	function toDateKey(value: string | Date): string {
		if (value instanceof Date) return value.toISOString().slice(0, 10);
		return String(value).slice(0, 10);
	}

	function buildBalanceSeries(
		currentBalance: number,
		transactions: TreasuryTransaction[],
	): BalancePoint[] {
		if (transactions.length === 0) return [];
		const netByDate = new Map<string, number>();
		for (const tx of transactions) {
			const dateKey = toDateKey(tx.transactionDate as string | Date);
			const delta = tx.type === 'income' ? tx.amount : -tx.amount;
			netByDate.set(dateKey, (netByDate.get(dateKey) ?? 0) + delta);
		}
		const datesDesc = [...netByDate.keys()].sort((a, b) => b.localeCompare(a));
		const pointsDesc: BalancePoint[] = [];
		let running = currentBalance;
		for (const date of datesDesc) {
			pointsDesc.push({ date, value: running });
			running -= netByDate.get(date) ?? 0;
		}
		return pointsDesc.reverse();
	}

	function sliceSeriesByRange(
		series: BalancePoint[],
		range: RangeId,
	): BalancePoint[] {
		if (series.length === 0) return [];
		const option = RANGE_OPTIONS.find((item) => item.id === range);
		if (!option || option.days === null) {
			return series.length === 1
				? [{ date: series[0].date, value: 0 }, series[0]]
				: series;
		}
		const cutoffMs = Date.now() + 7 * 60 * 60 * 1000 - option.days * 86_400_000;
		const cutoffDate = new Date(cutoffMs).toISOString().slice(0, 10);
		const inside = series.filter((pt) => pt.date >= cutoffDate);
		if (inside.length >= 2) return inside;
		const lastPoint = series[series.length - 1];
		const prior = [...series].reverse().find((pt) => pt.date < cutoffDate);
		if (prior && lastPoint)
			return [prior, ...inside.filter((pt) => pt.date !== prior.date)];
		return series.slice(-2);
	}

	let summary = $state<TreasurySummary | null>(null);
	let recentTx = $state<TreasuryTransaction[]>([]);
	let allRecentTx = $state<TreasuryTransaction[]>([]);
	let debtors = $state<DebtorRow[]>([]);
	let selectedRange = $state<RangeId>('30d');
	let loading = $state(true);
	let error = $state<string | null>(null);
	let selectedTx = $state<TreasuryTransaction | null>(null);

	function buildTypeSeries(
		transactions: TreasuryTransaction[],
		txType: 'income' | 'expense',
	): BalancePoint[] {
		const byDate = new Map<string, number>();
		for (const tx of transactions) {
			if (tx.type !== txType) continue;
			const dateKey = toDateKey(tx.transactionDate as string | Date);
			byDate.set(dateKey, (byDate.get(dateKey) ?? 0) + tx.amount);
		}
		return [...byDate.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([date, value]) => ({ date, value }));
	}

	let balanceSeries = $derived(
		summary ? buildBalanceSeries(summary.balance, allRecentTx) : [],
	);
	let incomePoints = $derived(buildTypeSeries(allRecentTx, 'income'));
	let expensePoints = $derived(buildTypeSeries(allRecentTx, 'expense'));
	let chartPoints = $derived(sliceSeriesByRange(balanceSeries, selectedRange));

	let settingsOpen = $state(false);
	let weeklyFee = $state('0');
	let startDate = $state('');
	let kasDay = $state<DayOfWeek>('friday');
	let saving = $state(false);

	let canUpdateSettings = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'treasury.update'),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const [sumRes, txRes, duesRes] = await Promise.all([
				api.treasury.summary.get(),
				api.treasury.transactions.get({ query: { page: 1, limit: 100 } }),
				api.treasury.dues.get({ query: { month: currentMonth } }),
			]);
			summary = unwrapApi(sumRes).data as TreasurySummary;
			allRecentTx = unwrapApi(txRes).data as TreasuryTransaction[];
			recentTx = allRecentTx.slice(0, 5);
			const matrix = unwrapApi(duesRes).data as TreasuryDuesMatrix;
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
			error =
				err instanceof ApiError
					? err.message
					: 'Ringkasan kas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function openSettings() {
		if (!summary) return;
		weeklyFee = String(summary.weeklyFee);
		startDate = summary.startDate;
		kasDay = summary.kasDay;
		settingsOpen = true;
	}

	async function saveSettings(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.treasury.settings.patch({
					weeklyFee: Number(weeklyFee),
					startDate,
					kasDay,
				}),
			);
			toast.success('Pengaturan kas diperbarui.');
			settingsOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Pengaturan kas gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});

	interface DebtorRow {
		id: string;
		username: string;
		displayName: string;
		avatarUrl: string | null;
		unpaidWeeks: number;
		totalOwed: number;
	}
</script>

<svelte:head>
	<title>Kas Kelas | XI RPL</title>
</svelte:head>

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
					onclick={openSettings}
					aria-label="Atur Kas"
					title="Atur Kas"
				>
					<IconSettings />
				</Button>
			{/if}
			<Button
				variant="outline"
				size="icon"
				href="/api/treasury/export"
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
			<Button variant="outline" onclick={openSettings}>
				<IconSettings data-icon="inline-start" />
				Atur Kas
			</Button>
		{/if}
		<Button
			variant="outline"
			href="/api/treasury/export"
			target="_blank"
			rel="noreferrer"
		>
			<IconDownload data-icon="inline-start" />
			Unduh XLSX
		</Button>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !summary}
		<div class="grid gap-4 lg:grid-cols-12">
			<Skeleton class="h-48 w-full rounded-3xl lg:col-span-6" />
			<Skeleton class="hidden h-48 w-full rounded-3xl lg:col-span-3 lg:block" />
			<Skeleton class="hidden h-48 w-full rounded-3xl lg:col-span-3 lg:block" />
		</div>
		<div class="grid gap-4 sm:grid-cols-2">
			<Skeleton class="h-32 w-full rounded-2xl" />
			<Skeleton class="h-32 w-full rounded-2xl" />
		</div>
	{:else if summary}
		<!-- Hero balance with trend chart + refined pastel income/spending cards -->
		<section class="grid gap-4 lg:grid-cols-12">
			<div
				class="relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl border border-brand/20 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--brand-soft)_92%,var(--card))_0%,var(--brand-soft)_100%)] pt-6 pb-5 text-foreground shadow-sm lg:col-span-6 lg:min-h-0 dark:border-white/10 dark:bg-[linear-gradient(145deg,var(--brand-ledge)_0%,color-mix(in_srgb,var(--brand-ledge)_65%,#0f172a)_100%)] dark:text-white dark:shadow-md"
			>
				<!-- Minimal decorative accent -->
				<div
					class="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-white/35 dark:bg-white/6"
					aria-hidden="true"
				></div>
				<IconWallet
					class="pointer-events-none absolute top-5 right-5 hidden size-14 text-brand-ink/14 sm:size-16 lg:block dark:text-white/14"
					stroke={1.35}
					aria-hidden="true"
				/>

				<div
					class="relative z-10 flex items-start justify-between gap-3 px-5 sm:px-6"
				>
					<div class="flex min-w-0 flex-col gap-0.5">
						<p
							class="text-sm font-medium text-foreground/65 dark:text-white/75"
						>
							Saldo Kelas
						</p>
						<p
							class="font-display truncate text-3xl leading-tight font-bold tracking-tight tabular-nums sm:text-[2.75rem]"
						>
							{formatRupiah(summary.balance)}
						</p>
					</div>

					<!-- Mobile compact Pemasukan & Pengeluaran -->
					<div
						class="flex shrink-0 flex-col items-end gap-1.5 pt-0.5 lg:hidden"
					>
						<div
							class="flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-success-ink tabular-nums dark:text-emerald-300"
						>
							<IconArrowDownLeft class="size-3.5 shrink-0" stroke={2.25} />
							<span>{formatRupiah(summary.totalIncome)}</span>
						</div>
						<div
							class="flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-danger-ink tabular-nums dark:text-rose-300"
						>
							<IconArrowUpRight class="size-3.5 shrink-0" stroke={2.25} />
							<span>{formatRupiah(summary.totalExpense)}</span>
						</div>
					</div>
				</div>

				<div class="relative z-10 mt-4 w-full lg:mt-3">
					{#if chartPoints.length >= 2}
						<BalanceTrendChart points={chartPoints} height={48} />
					{:else}
						<div class="h-8" aria-hidden="true"></div>
					{/if}
				</div>

				<div class="relative z-10 mt-2 flex items-center gap-1 px-5 sm:px-6">
					{#each RANGE_OPTIONS as option (option.id)}
						<button
							type="button"
							onclick={() => (selectedRange = option.id)}
							class={cn(
								'rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors',
								selectedRange === option.id
									? 'bg-background/80 text-foreground shadow-xs dark:bg-white/20 dark:text-white'
									: 'text-foreground/50 hover:text-foreground dark:text-white/55 dark:hover:text-white',
							)}
						>
							{option.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Desktop Pemasukan & Pengeluaran pastel cards -->
			<div class="hidden grid-cols-2 gap-3 sm:gap-4 lg:col-span-6 lg:grid">
				<div
					class="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-success/20 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--success-soft)_92%,var(--card))_0%,var(--success-soft)_100%)] pt-4 pb-4 shadow-xs sm:pt-5 sm:pb-5 dark:border-success/20 dark:bg-[linear-gradient(145deg,color-mix(in_srgb,var(--success-soft)_42%,var(--card))_0%,color-mix(in_srgb,var(--success-soft)_28%,var(--card))_100%)] dark:shadow-none"
				>
					<div
						class="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-white/45 dark:bg-white/6"
						aria-hidden="true"
					></div>
					<div class="relative z-10 px-4 sm:px-5">
						<p
							class="font-display truncate text-xl font-bold tracking-tight text-success-ink tabular-nums sm:text-2xl xl:text-[1.7rem]"
						>
							{formatRupiah(summary.totalIncome)}
						</p>
						<p
							class="mt-0.5 text-xs font-medium text-success-ink/75 sm:text-sm"
						>
							Pemasukan
						</p>
					</div>
					<div class="relative z-10 mt-3 w-full">
						{#if incomePoints.length >= 2}
							<BalanceTrendChart
								points={incomePoints}
								height={30}
								variant="success"
								interactive={false}
							/>
						{:else}
							<div class="h-7" aria-hidden="true"></div>
						{/if}
					</div>
					<div
						class="relative z-10 mt-3 flex items-center justify-between gap-2 px-4 sm:px-5"
					>
						<span
							class="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background/90 text-success-ink shadow-xs sm:size-9"
							aria-hidden="true"
						>
							<IconArrowDownLeft class="size-4 sm:size-4.5" stroke={2} />
						</span>
						<span class="text-xs font-medium text-success-ink/75">
							Total masuk
						</span>
					</div>
				</div>

				<div
					class="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-danger/20 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--danger-soft)_92%,var(--card))_0%,var(--danger-soft)_100%)] pt-4 pb-4 shadow-xs sm:pt-5 sm:pb-5 dark:border-danger/20 dark:bg-[linear-gradient(145deg,color-mix(in_srgb,var(--danger-soft)_42%,var(--card))_0%,color-mix(in_srgb,var(--danger-soft)_28%,var(--card))_100%)] dark:shadow-none"
				>
					<div
						class="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-white/45 dark:bg-white/6"
						aria-hidden="true"
					></div>
					<div class="relative z-10 px-4 sm:px-5">
						<p
							class="font-display truncate text-xl font-bold tracking-tight text-danger-ink tabular-nums sm:text-2xl xl:text-[1.7rem]"
						>
							{formatRupiah(summary.totalExpense)}
						</p>
						<p class="mt-0.5 text-xs font-medium text-danger-ink/75 sm:text-sm">
							Pengeluaran
						</p>
					</div>
					<div class="relative z-10 mt-3 w-full">
						{#if expensePoints.length >= 2}
							<BalanceTrendChart
								points={expensePoints}
								height={30}
								variant="danger"
								interactive={false}
							/>
						{:else}
							<div class="h-7" aria-hidden="true"></div>
						{/if}
					</div>
					<div
						class="relative z-10 mt-3 flex items-center justify-between gap-2 px-4 sm:px-5"
					>
						<span
							class="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background/90 text-danger-ink shadow-xs sm:size-9"
							aria-hidden="true"
						>
							<IconArrowUpRight class="size-4 sm:size-4.5" stroke={2} />
						</span>
						<span class="text-xs font-medium text-danger-ink/75">
							Total keluar
						</span>
					</div>
				</div>
			</div>
		</section>

		<!-- 2 card buttons -->
		<section class="grid gap-4 sm:grid-cols-2">
			<a
				href="/treasury/ledger"
				class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl border-brand/45 bg-[linear-gradient(135deg,var(--brand-soft)_0%,var(--card)_100%)] p-5 [--ledge-color:color-mix(in_srgb,var(--brand)_45%,var(--ledge))] hover:border-brand/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<svg
					viewBox="0 0 220 140"
					fill="none"
					aria-hidden="true"
					class="pointer-events-none absolute -right-2 -bottom-3 h-[84%] w-auto text-brand opacity-70 transition-transform duration-300 ease-out [mask-image:linear-gradient(245deg,black_22%,transparent_84%)] group-hover:-translate-y-0.5 group-hover:scale-105 dark:opacity-55"
				>
					<defs>
						<linearGradient id="kas-ledger-card" x1="0" y1="0" x2="1" y2="1">
							<stop offset="0%" stop-color="currentColor" stop-opacity="0.28" />
							<stop
								offset="100%"
								stop-color="currentColor"
								stop-opacity="0.06"
							/>
						</linearGradient>
					</defs>
					<!-- Back receipt sheet -->
					<g transform="rotate(8 145 72)">
						<rect
							x="96"
							y="12"
							width="88"
							height="112"
							rx="12"
							fill="currentColor"
							fill-opacity="0.1"
							stroke="currentColor"
							stroke-opacity="0.22"
							stroke-width="1.5"
						/>
						<rect
							x="112"
							y="28"
							width="40"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.24"
						/>
						<rect
							x="112"
							y="42"
							width="56"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.16"
						/>
						<rect
							x="112"
							y="52"
							width="48"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.14"
						/>
					</g>
					<!-- Front tilted ledger sheet -->
					<g transform="rotate(-6 155 78)">
						<rect
							x="104"
							y="22"
							width="102"
							height="110"
							rx="14"
							fill="url(#kas-ledger-card)"
							stroke="currentColor"
							stroke-opacity="0.32"
							stroke-width="1.5"
						/>
						<!-- Ledger header bar -->
						<circle
							cx="122"
							cy="42"
							r="7"
							fill="currentColor"
							fill-opacity="0.35"
						/>
						<rect
							x="135"
							y="37"
							width="46"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.4"
						/>
						<rect
							x="135"
							y="46"
							width="28"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.22"
						/>
						<!-- Transaction rows -->
						<rect
							x="116"
							y="64"
							width="76"
							height="16"
							rx="6"
							fill="currentColor"
							fill-opacity="0.14"
						/>
						<circle
							cx="126"
							cy="72"
							r="3.5"
							fill="currentColor"
							fill-opacity="0.45"
						/>
						<rect
							x="134"
							y="70"
							width="30"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.32"
						/>
						<rect
							x="172"
							y="70"
							width="14"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.45"
						/>

						<rect
							x="116"
							y="86"
							width="76"
							height="16"
							rx="6"
							fill="currentColor"
							fill-opacity="0.12"
						/>
						<circle
							cx="126"
							cy="94"
							r="3.5"
							fill="currentColor"
							fill-opacity="0.3"
						/>
						<rect
							x="134"
							y="92"
							width="24"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.26"
						/>
						<rect
							x="170"
							y="92"
							width="16"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.32"
						/>

						<rect
							x="116"
							y="108"
							width="76"
							height="16"
							rx="6"
							fill="currentColor"
							fill-opacity="0.1"
						/>
						<circle
							cx="126"
							cy="116"
							r="3.5"
							fill="currentColor"
							fill-opacity="0.35"
						/>
						<rect
							x="134"
							y="114"
							width="34"
							height="4"
							rx="2"
							fill="currentColor"
							fill-opacity="0.26"
						/>
					</g>
				</svg>
				<div class="relative z-10 flex flex-col gap-3">
					<div class="flex items-center justify-between gap-2">
						<span
							class="flex size-10 items-center justify-center rounded-full bg-brand text-brand-fg shadow-sm"
							aria-hidden="true"
						>
							<IconBook2 class="size-5" stroke={2} />
						</span>
						<IconChevronRight
							class="size-5 shrink-0 text-brand-ink/70 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-brand-ink"
							stroke={2.25}
							aria-hidden="true"
						/>
					</div>
					<div>
						<h2 class="font-display text-lg font-semibold text-foreground">
							Buku Kas
						</h2>
						<p class="text-muted-foreground mt-0.5 text-sm">
							Lihat semua riwayat pemasukan dan pengeluaran per bulan.
						</p>
					</div>
				</div>
			</a>

			<a
				href="/treasury/matrix"
				class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl border-warning/50 bg-[linear-gradient(135deg,var(--warning-soft)_0%,var(--card)_100%)] p-5 [--ledge-color:color-mix(in_srgb,var(--warning)_55%,var(--ledge))] hover:border-warning/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<svg
					viewBox="0 0 220 140"
					fill="none"
					aria-hidden="true"
					class="pointer-events-none absolute -right-2 -bottom-3 h-[84%] w-auto text-warning-ink opacity-65 transition-transform duration-300 ease-out [mask-image:linear-gradient(245deg,black_22%,transparent_84%)] group-hover:-translate-y-0.5 group-hover:scale-105 dark:text-warning dark:opacity-55"
				>
					<defs>
						<linearGradient id="kas-matrix-card" x1="0" y1="0" x2="1" y2="1">
							<stop offset="0%" stop-color="currentColor" stop-opacity="0.26" />
							<stop
								offset="100%"
								stop-color="currentColor"
								stop-opacity="0.06"
							/>
						</linearGradient>
					</defs>
					<!-- Tilted background grid sheet -->
					<g transform="rotate(7 148 72)">
						<rect
							x="98"
							y="12"
							width="102"
							height="108"
							rx="12"
							fill="currentColor"
							fill-opacity="0.09"
							stroke="currentColor"
							stroke-opacity="0.2"
							stroke-width="1.5"
						/>
					</g>
					<!-- Main payment matrix card -->
					<g transform="rotate(-5 154 78)">
						<rect
							x="96"
							y="20"
							width="112"
							height="112"
							rx="14"
							fill="url(#kas-matrix-card)"
							stroke="currentColor"
							stroke-opacity="0.3"
							stroke-width="1.5"
						/>
						<!-- Matrix columns header -->
						<rect
							x="112"
							y="34"
							width="22"
							height="5"
							rx="2.5"
							fill="currentColor"
							fill-opacity="0.32"
						/>
						<rect
							x="142"
							y="34"
							width="12"
							height="5"
							rx="2.5"
							fill="currentColor"
							fill-opacity="0.22"
						/>
						<rect
							x="160"
							y="34"
							width="12"
							height="5"
							rx="2.5"
							fill="currentColor"
							fill-opacity="0.22"
						/>
						<rect
							x="178"
							y="34"
							width="12"
							height="5"
							rx="2.5"
							fill="currentColor"
							fill-opacity="0.22"
						/>
						<!-- Row 1 -->
						<rect
							x="112"
							y="50"
							width="22"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.28"
						/>
						<rect
							x="142"
							y="46"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.48"
						/>
						<rect
							x="160"
							y="46"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.42"
						/>
						<rect
							x="178"
							y="46"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.18"
							stroke="currentColor"
							stroke-opacity="0.35"
							stroke-width="1"
						/>
						<!-- Row 2 -->
						<rect
							x="112"
							y="70"
							width="18"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.24"
						/>
						<rect
							x="142"
							y="66"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.42"
						/>
						<rect
							x="160"
							y="66"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.18"
							stroke="currentColor"
							stroke-opacity="0.35"
							stroke-width="1"
						/>
						<rect
							x="178"
							y="66"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.48"
						/>
						<!-- Row 3 -->
						<rect
							x="112"
							y="90"
							width="24"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.24"
						/>
						<rect
							x="142"
							y="86"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.48"
						/>
						<rect
							x="160"
							y="86"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.48"
						/>
						<rect
							x="178"
							y="86"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.42"
						/>
						<!-- Row 4 -->
						<rect
							x="112"
							y="110"
							width="16"
							height="6"
							rx="3"
							fill="currentColor"
							fill-opacity="0.2"
						/>
						<rect
							x="142"
							y="106"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.18"
							stroke="currentColor"
							stroke-opacity="0.35"
							stroke-width="1"
						/>
						<rect
							x="160"
							y="106"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.42"
						/>
						<rect
							x="178"
							y="106"
							width="12"
							height="12"
							rx="4"
							fill="currentColor"
							fill-opacity="0.42"
						/>
					</g>
				</svg>
				<div class="relative z-10 flex flex-col gap-3">
					<div class="flex items-center justify-between gap-2">
						<span
							class="flex size-10 items-center justify-center rounded-full bg-warning text-warning-fg shadow-sm"
							aria-hidden="true"
						>
							<IconGridDots class="size-5" stroke={2} />
						</span>
						<IconChevronRight
							class="size-5 shrink-0 text-warning-ink/70 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-warning-ink"
							stroke={2.25}
							aria-hidden="true"
						/>
					</div>
					<div>
						<h2 class="font-display text-lg font-semibold text-foreground">
							Matriks Kas
						</h2>
						<p class="text-muted-foreground mt-0.5 text-sm">
							Pantau status lunas dan cicilan iuran mingguan seluruh siswa.
						</p>
					</div>
				</div>
			</a>
		</section>

		<!-- Bottom row: recent transactions + students with tunggakan -->
		<section class="grid gap-6 lg:grid-cols-2">
			<div class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<h2
						class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
					>
						Riwayat Transaksi
					</h2>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									size="icon"
									href="/treasury/ledger"
									aria-label="Lihat semua"
									class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
								>
									<IconArrowRight
										stroke={2.25}
										class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
									/>
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Lihat semua</Tooltip.Content>
					</Tooltip.Root>
				</div>

				{#if recentTx.length === 0}
					<Empty.Root
						class="rounded-2xl border border-dashed border-border py-10"
					>
						<Empty.Header>
							<Empty.Title>Belum ada transaksi</Empty.Title>
							<Empty.Description>
								Catat pemasukan atau pengeluaran pertama di Buku Kas.
							</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div
						class="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:shadow-none"
					>
						{#each recentTx as tx (tx.id)}
							<button
								type="button"
								onclick={() => (selectedTx = tx)}
								class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
							>
								<div class="flex min-w-0 items-center gap-3">
									<span
										class={cn(
											'flex size-9 shrink-0 items-center justify-center rounded-full',
											tx.type === 'income'
												? 'bg-success-soft text-success-ink'
												: 'bg-danger-soft text-danger-ink',
										)}
										aria-hidden="true"
									>
										{#if tx.type === 'income' && tx.incomeSource === 'dues'}
											<IconCoins class="size-4.5" stroke={2} />
										{:else if tx.type === 'income'}
											<IconArrowDownLeft class="size-4.5" stroke={2} />
										{:else}
											<IconArrowUpRight class="size-4.5" stroke={2} />
										{/if}
									</span>
									<div class="min-w-0">
										<p class="truncate text-sm font-semibold text-foreground">
											{tx.title}
										</p>
										<p
											class="text-muted-foreground truncate text-xs tabular-nums"
										>
											{formatWibShortDate(tx.transactionDate)}
										</p>
									</div>
								</div>
								<span
									class={cn(
										'shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums',
										tx.type === 'income'
											? 'text-success-ink'
											: 'text-foreground',
									)}
								>
									{tx.type === 'income' ? '+' : '-'}{formatRupiah(tx.amount)}
								</span>
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<div class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<h2
						class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
					>
						Daftar Tunggakan
					</h2>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									size="icon"
									href="/treasury/matrix"
									aria-label="Lihat matriks"
									class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
								>
									<IconArrowRight
										stroke={2.25}
										class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
									/>
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Lihat matriks</Tooltip.Content>
					</Tooltip.Root>
				</div>

				{#if debtors.length === 0}
					<Empty.Root
						class="rounded-2xl border border-dashed border-border py-10"
					>
						<Empty.Header>
							<Empty.Media variant="icon"><IconAlertCircle /></Empty.Media>
							<Empty.Title>Semua lunas</Empty.Title>
							<Empty.Description>
								Tidak ada siswa yang memiliki tunggakan kas saat ini.
							</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div
						class="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:shadow-none"
					>
						{#each debtors as debtor (debtor.id)}
							<a
								href={`/u/${encodeURIComponent(debtor.username)}`}
								class="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
							>
								<div class="flex min-w-0 items-center gap-3">
									<UserAvatar
										name={debtor.displayName}
										src={debtor.avatarUrl}
										size="sm"
									/>
									<div class="min-w-0">
										<p class="truncate text-sm font-semibold text-foreground">
											{debtor.displayName}
										</p>
										<p class="text-muted-foreground text-xs tabular-nums">
											{debtor.unpaidWeeks} minggu belum lunas
										</p>
									</div>
								</div>
								<span
									class="shrink-0 text-sm font-semibold text-danger-ink whitespace-nowrap tabular-nums"
								>
									{formatRupiah(debtor.totalOwed)}
								</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
		</section>
	{/if}
</div>

<Dialog.Root bind:open={settingsOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Pengaturan Kas</Dialog.Title>
			<Dialog.Description>
				Atur nominal iuran mingguan, tanggal mulai, dan hari penagihan rutin.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveSettings}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="kas-fee">
						Iuran Mingguan (Rp)
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="kas-fee"
						type="text"
						inputmode="numeric"
						value={weeklyFee ? Number(weeklyFee).toLocaleString('id-ID') : ''}
						oninput={(e) => {
							const input = e.currentTarget as HTMLInputElement;
							const digits = input.value.replace(/\D/g, '');
							weeklyFee = digits;
							input.value = digits
								? Number(digits).toLocaleString('id-ID')
								: '';
						}}
						placeholder="5.000"
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="kas-start">
						Tanggal Mulai
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<DatePicker id="kas-start" bind:value={startDate} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="kas-day">Hari Kas Rutin</Field.FieldLabel>
					<Select.Root type="single" bind:value={kasDay}>
						<Select.Trigger id="kas-day" class="w-full">
							{DAY_OPTIONS.find((item) => item.value === kasDay)?.label ??
								kasDay}
						</Select.Trigger>
						<Select.Content>
							<Select.Group>
								{#each DAY_OPTIONS as option (option.value)}
									<Select.Item value={option.value}>{option.label}</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</Field.Field>
			</Field.FieldGroup>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (settingsOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<TransactionDetailDialog bind:transaction={selectedTx} />
