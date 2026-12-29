<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { TreasuryTransaction } from '#lib/features/treasury/types.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah, formatWibShortDate } from '#lib/utils/format.js';

	let {
		transactions,
		loading,
		error,
		onRetry,
		onSelect,
	}: {
		transactions: TreasuryTransaction[];
		loading: boolean;
		error: string | null;
		onRetry: () => void;
		onSelect: (tx: TreasuryTransaction) => void;
	} = $props();
</script>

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

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={onRetry}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && transactions.length === 0}
		<div
			class="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card"
		>
			{#each [0, 1, 2, 3] as i (i)}
				<div class="flex items-center justify-between gap-3 px-4 py-3">
					<div class="flex items-center gap-3">
						<Skeleton class="size-9 rounded-full" />
						<div class="space-y-1.5">
							<Skeleton class="h-4 w-36" />
							<Skeleton class="h-3 w-20" />
						</div>
					</div>
					<Skeleton class="h-4 w-20" />
				</div>
			{/each}
		</div>
	{:else if transactions.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-10">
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
			{#each transactions as tx (tx.id)}
				<button
					type="button"
					onclick={() => onSelect(tx)}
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
							<p class="text-muted-foreground truncate text-xs tabular-nums">
								{formatWibShortDate(tx.transactionDate)}
							</p>
						</div>
					</div>
					<span
						class={cn(
							'shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums',
							tx.type === 'income' ? 'text-success-ink' : 'text-foreground',
						)}
					>
						{tx.type === 'income' ? '+' : '-'}{formatRupiah(tx.amount)}
					</span>
				</button>
			{/each}
		</div>
	{/if}
</div>
