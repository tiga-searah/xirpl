<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconArrowsSort from '@tabler/icons-svelte-runes/icons/arrows-sort';
	import IconArrowsSplit2 from '@tabler/icons-svelte-runes/icons/arrows-split-2';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		formatRupiah,
		formatWibShortDate,
		formatWibTime,
	} from '#lib/utils/format.js';
	import {
		type BazaarOrder,
		flavorChipClass,
		formatFlavorLabel,
		groupFlavors,
		type SortDir,
		type SortKey,
		TABLE_COLUMNS,
	} from './bazaar-utils.js';

	let {
		items,
		sortKey,
		sortDir,
		canUpdate,
		canDelete,
		busyId,
		onSort,
		onToggleDone,
		onRequestDelete,
	}: {
		items: BazaarOrder[];
		sortKey: SortKey;
		sortDir: SortDir;
		canUpdate: boolean;
		canDelete: boolean;
		busyId: string | null;
		onSort: (key: SortKey) => void;
		onToggleDone: (order: BazaarOrder) => void;
		onRequestDelete: (target: { id: string; customer: string }) => void;
	} = $props();
</script>

<Table.Root>
	<Table.Header>
		<Table.Row
			class="bg-muted text-muted-foreground border-dashed text-left text-xs font-semibold hover:bg-muted"
		>
			{#each TABLE_COLUMNS as col (col.key)}
				{const isSorted = $derived(sortKey === col.key)}
				<Table.Head
					onclick={() => onSort(col.key)}
					class="group/th cursor-pointer px-3 py-2 select-none whitespace-nowrap transition-colors hover:bg-black/5 dark:hover:bg-white/5"
					aria-sort={isSorted
						? sortDir === 'asc'
							? 'ascending'
							: 'descending'
						: 'none'}
				>
					<div class="flex items-center gap-1.5">
						<span>{col.label}</span>
						{#if isSorted}
							{#if sortDir === 'asc'}
								<IconArrowUp class="size-4 text-primary" />
							{:else}
								<IconArrowDown class="size-4 text-primary" />
							{/if}
						{:else}
							<IconArrowsSort
								class="size-3.5 opacity-30 transition-opacity group-hover/th:opacity-100"
							/>
						{/if}
					</div>
				</Table.Head>
			{/each}
			{#if canUpdate || canDelete}
				<Table.Head class="px-3 py-2 text-right">Aksi</Table.Head>
			{/if}
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each items as order (order.id)}
			{const groups = $derived(groupFlavors(order.foodFlavors, order.foodQty))}
			<Table.Row
				class={cn(
					'border-dashed',
					order.done
						? 'bg-success-soft/80 text-success-ink'
						: 'bg-card even:bg-muted/30',
				)}
			>
				<Table.Cell class="px-3 py-2 font-semibold whitespace-nowrap">
					<span class="flex items-center gap-1.5">
						{#if order.done}
							<IconCheck class="size-4 shrink-0 text-success-ink" />
						{/if}
						{order.buyerName}
					</span>
					{#if order.location}
						<p class="text-muted-foreground text-xs font-normal">
							{order.location}
						</p>
					{/if}
				</Table.Cell>
				<Table.Cell class="px-3 py-2 whitespace-nowrap">
					{order.sellerName}
				</Table.Cell>
				<Table.Cell class="px-3 py-2 tabular-nums whitespace-nowrap">
					{order.foodQty} porsi
				</Table.Cell>
				<Table.Cell class="px-3 py-2">
					{#if groups.length > 0}
						<div class="flex flex-wrap gap-1">
							{#each groups as group (group.entry)}
								<span class="inline-flex items-center gap-0.5">
									<span
										class={cn(
											'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
											flavorChipClass(group.entry),
										)}
									>
										{#if group.entry.includes('+')}
											<IconArrowsSplit2 class="size-3.5" aria-hidden="true" />
										{/if}
										{formatFlavorLabel(group.entry)}
									</span>
									{#if group.count > 1}
										<span
											class="text-muted-foreground text-xs font-medium tabular-nums"
										>
											×{group.count}
										</span>
									{/if}
								</span>
							{/each}
						</div>
					{:else}
						<span class="text-muted-foreground">—</span>
					{/if}
				</Table.Cell>
				<Table.Cell class="px-3 py-2 tabular-nums whitespace-nowrap">
					{order.drinkQty} cup
				</Table.Cell>
				<Table.Cell
					class="px-3 py-2 font-semibold tabular-nums whitespace-nowrap"
				>
					{formatRupiah(order.price)}
				</Table.Cell>
				<Table.Cell class="text-muted-foreground max-w-56 truncate px-3 py-2">
					{order.notes ?? '—'}
				</Table.Cell>
				<Table.Cell
					class="text-muted-foreground px-3 py-2 text-xs font-medium whitespace-nowrap tabular-nums"
				>
					{formatWibShortDate(order.createdAt)} ·
					{formatWibTime(order.createdAt)}
				</Table.Cell>
				{#if canUpdate || canDelete}
					<Table.Cell class="px-3 py-2">
						<span class="flex justify-end gap-1">
							{#if canUpdate}
								<Button
									type="button"
									variant={order.done ? 'outline' : 'default'}
									size="xs"
									disabled={busyId === order.id}
									onclick={() => onToggleDone(order)}
									aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.buyerName}`}
								>
									<IconCheck />
									{order.done ? 'Batal' : 'Selesai'}
								</Button>
							{/if}
							{#if canDelete}
								<Button
									type="button"
									variant="destructive"
									size="icon-xs"
									disabled={busyId === order.id}
									aria-label={`Hapus pesanan ${order.buyerName}`}
									onclick={() =>
										onRequestDelete({
											id: order.id,
											customer: order.buyerName,
										})}
								>
									<IconTrash />
								</Button>
							{/if}
						</span>
					</Table.Cell>
				{/if}
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
