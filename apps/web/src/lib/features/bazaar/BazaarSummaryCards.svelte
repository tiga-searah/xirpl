<script lang="ts">
	import IconCoffee from '@tabler/icons-svelte-runes/icons/coffee';
	import IconToolsKitchen2 from '@tabler/icons-svelte-runes/icons/tools-kitchen-2';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import type { BazaarSummary, OrderSummaryTotals } from './bazaar-utils.js';

	let {
		summary,
		totals,
		orderCount,
		loading,
	}: {
		summary: BazaarSummary | null;
		totals: OrderSummaryTotals;
		orderCount: number;
		loading: boolean;
	} = $props();
</script>

{#if loading && !summary}
	<div
		class="grid grid-cols-2 gap-3 sm:grid-cols-4"
		role="status"
		aria-label="Memuat rekap pesanan"
	>
		{#each [0, 1, 2, 3] as i (i)}
			<Skeleton class="h-24 rounded-2xl" />
		{/each}
	</div>
{:else}
	<section
		class="grid grid-cols-2 gap-3 sm:grid-cols-4"
		aria-label="Rekap pesanan"
	>
		<div
			class="border border-brand/40 bg-brand-soft/70 text-brand-ink rounded-2xl p-3"
		>
			<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
				<IconUsers class="size-4" aria-hidden="true" /> Pesanan
			</p>
			<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
				{summary?.totals.orders ?? orderCount}
			</p>
			<p class="text-xs font-medium opacity-70 tabular-nums">
				{summary?.totals.doneOrders ?? totals.doneCount} selesai
			</p>
		</div>

		<div
			class="border rounded-2xl border-streak/60 bg-warning-soft/80 p-3 text-warning-ink"
		>
			<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
				<IconToolsKitchen2 class="size-4" aria-hidden="true" /> Pangsit Sitt
			</p>
			<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
				{summary?.totals.foodQty ?? totals.foodCount}
			</p>
			<p class="text-xs font-medium opacity-70">porsi</p>
		</div>

		<div
			class="border rounded-2xl border-success/70 bg-success-soft/80 p-3 text-success-ink"
		>
			<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
				<IconCoffee class="size-4" aria-hidden="true" /> Es Lemon Tea Mager
			</p>
			<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
				{summary?.totals.drinkQty ?? totals.drinkCount}
			</p>
			<p class="text-xs font-medium opacity-70">cup</p>
		</div>

		<div
			class="border border-warning/70 bg-warning-soft/80 text-warning-ink rounded-2xl p-3"
		>
			<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
				<IconWallet class="size-4" aria-hidden="true" /> Total penjualan
			</p>
			<p class="font-display mt-1 truncate text-2xl font-semibold tabular-nums">
				{formatRupiah(summary?.totals.revenue ?? totals.totalPrice)}
			</p>
			<p class="text-xs font-medium opacity-70 tabular-nums">
				{(summary?.totals.foodQty ?? totals.foodCount) +
					(summary?.totals.drinkQty ?? totals.drinkCount)}
				item
			</p>
		</div>
	</section>
{/if}
