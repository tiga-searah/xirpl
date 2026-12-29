<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import BalanceTrendChart, {
		type BalancePoint,
	} from '#lib/features/treasury/BalanceTrendChart.svelte';
	import type {
		TreasurySummary,
		TreasuryTransaction,
	} from '#lib/features/treasury/types.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah } from '#lib/utils/format.js';

	const RANGE_OPTIONS = [
		{ id: '7d', label: '7H', days: 7 },
		{ id: '30d', label: '30H', days: 30 },
		{ id: '90d', label: '90H', days: 90 },
		{ id: 'all', label: 'Semua', days: null },
	] as const;

	type RangeId = (typeof RANGE_OPTIONS)[number]['id'];

	let {
		summary,
		transactions,
		loading,
		error,
		onRetry,
	}: {
		summary: TreasurySummary | null;
		transactions: TreasuryTransaction[];
		loading: boolean;
		error: string | null;
		onRetry: () => void;
	} = $props();

	let selectedRange = $state<RangeId>('30d');

	function toDateKey(value: string | Date): string {
		if (value instanceof Date) return value.toISOString().slice(0, 10);
		return String(value).slice(0, 10);
	}

	function buildBalanceSeries(
		currentBalance: number,
		txList: TreasuryTransaction[],
	): BalancePoint[] {
		if (txList.length === 0) return [];
		const netByDate = new Map<string, number>();
		for (const tx of txList) {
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

	function buildTypeSeries(
		txList: TreasuryTransaction[],
		txType: 'income' | 'expense',
	): BalancePoint[] {
		const byDate = new Map<string, number>();
		for (const tx of txList) {
			if (tx.type !== txType) continue;
			const dateKey = toDateKey(tx.transactionDate as string | Date);
			byDate.set(dateKey, (byDate.get(dateKey) ?? 0) + tx.amount);
		}
		return [...byDate.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([date, value]) => ({ date, value }));
	}

	let balanceSeries = $derived(
		summary ? buildBalanceSeries(summary.balance, transactions) : [],
	);
	let incomePoints = $derived(buildTypeSeries(transactions, 'income'));
	let expensePoints = $derived(buildTypeSeries(transactions, 'expense'));
	let chartPoints = $derived(sliceSeriesByRange(balanceSeries, selectedRange));
</script>

{#if error}
	<Alert.Root variant="destructive">
		<Alert.Description
			class="flex flex-wrap items-center justify-between gap-2"
		>
			<span>{error}</span>
			<Button variant="outline" size="sm" onclick={onRetry}>Coba lagi</Button>
		</Alert.Description>
	</Alert.Root>
{:else if loading && !summary}
	<div class="grid gap-4 lg:grid-cols-12">
		<Skeleton class="h-52 w-full rounded-3xl lg:col-span-6 lg:h-48" />
		<Skeleton class="hidden h-48 w-full rounded-3xl lg:col-span-3 lg:block" />
		<Skeleton class="hidden h-48 w-full rounded-3xl lg:col-span-3 lg:block" />
	</div>
{:else if summary}
	<section class="grid gap-4 lg:grid-cols-12">
		<div
			class="relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl border border-brand/20 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--brand-soft)_92%,var(--card))_0%,var(--brand-soft)_100%)] pt-6 pb-5 text-foreground shadow-sm lg:col-span-6 lg:min-h-0 dark:border-white/10 dark:bg-[linear-gradient(145deg,var(--brand-ledge)_0%,color-mix(in_srgb,var(--brand-ledge)_65%,#0f172a)_100%)] dark:text-white dark:shadow-md"
		>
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
					<p class="text-sm font-medium text-foreground/65 dark:text-white/75">
						Saldo Kelas
					</p>
					<p
						class="font-display truncate text-3xl leading-tight font-bold tracking-tight tabular-nums sm:text-[2.75rem]"
					>
						{formatRupiah(summary.balance)}
					</p>
				</div>

				<div class="flex shrink-0 flex-col items-end gap-1.5 pt-0.5 lg:hidden">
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
					<p class="mt-0.5 text-xs font-medium text-success-ink/75 sm:text-sm">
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
{/if}
