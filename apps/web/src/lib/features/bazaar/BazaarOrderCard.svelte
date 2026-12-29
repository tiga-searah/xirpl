<script lang="ts">
	import IconArrowsSplit2 from '@tabler/icons-svelte-runes/icons/arrows-split-2';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { Button } from '#lib/components/ui/button/index.js';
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
	} from './bazaar-utils.js';

	let {
		order,
		canUpdate,
		canDelete,
		busy,
		onToggleDone,
		onRequestDelete,
	}: {
		order: BazaarOrder;
		canUpdate: boolean;
		canDelete: boolean;
		busy: boolean;
		onToggleDone: (order: BazaarOrder) => void;
		onRequestDelete: (target: { id: string; customer: string }) => void;
	} = $props();

	let groups = $derived(groupFlavors(order.foodFlavors, order.foodQty));
</script>

<li
	class={cn(
		'border relative overflow-hidden rounded-2xl p-4',
		order.done
			? 'border-success/70 bg-success-soft/80 [--ledge-color:color-mix(in_srgb,var(--success)_35%,transparent)]'
			: 'bg-card border-border',
	)}
>
	<span
		class="border-border absolute inset-y-0 left-0 border-r-2"
		aria-hidden="true"
	></span>
	<div class="flex flex-wrap items-start justify-between gap-2 pl-2">
		<div class="min-w-0">
			<h3 class="font-display truncate text-lg font-semibold">
				{order.buyerName}
			</h3>
			<p
				class="text-muted-foreground flex items-center gap-1 text-sm font-medium"
			>
				<IconUsers class="size-4 shrink-0" aria-hidden="true" />
				<span class="truncate">
					Penjual: {order.sellerName}{#if order.location}
						· {order.location}
					{/if}
				</span>
			</p>
		</div>
		<div class="text-right">
			<strong class="font-display block text-lg font-semibold tabular-nums">
				{formatRupiah(order.price)}
			</strong>
			{#if order.done}
				<span
					class="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-xs font-medium text-success-fg"
				>
					<IconCheck class="size-3.5" aria-hidden="true" /> Selesai
				</span>
			{/if}
		</div>
	</div>

	<dl class="mt-3 grid grid-cols-2 gap-2 pl-2 text-sm">
		<div>
			<dt class="text-muted-foreground text-xs font-medium">Pangsit Sitt</dt>
			<dd class="font-semibold tabular-nums">{order.foodQty} porsi</dd>
		</div>
		<div>
			<dt class="text-muted-foreground text-xs font-medium">
				Es Lemon Tea Mager
			</dt>
			<dd class="font-semibold tabular-nums">{order.drinkQty} cup</dd>
		</div>
	</dl>

	{#if groups.length > 0}
		<ul class="mt-2 flex flex-wrap gap-1.5 pl-2">
			{#each groups as group (group.entry)}
				<li class="flex items-center gap-1">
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
					<span class="text-muted-foreground text-xs font-medium tabular-nums">
						×{group.count}
					</span>
				</li>
			{/each}
		</ul>
	{/if}

	{#if order.notes}
		<p
			class="mt-2 ml-2 rounded-lg bg-black/5 px-2 py-1 text-sm font-medium whitespace-pre-wrap dark:bg-white/5"
		>
			{order.notes}
		</p>
	{/if}

	<p class="text-muted-foreground mt-2 pl-2 text-xs font-medium tabular-nums">
		Dibuat: {formatWibShortDate(order.createdAt)} ·
		{formatWibTime(order.createdAt)}
	</p>

	{#if canUpdate || canDelete}
		<div class="mt-3 flex flex-wrap gap-2 pl-2">
			{#if canUpdate}
				<Button
					type="button"
					variant={order.done ? 'outline' : 'default'}
					size="sm"
					disabled={busy}
					onclick={() => onToggleDone(order)}
					aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.buyerName}`}
				>
					<IconCheck />
					{order.done ? 'Batal selesai' : 'Pesanan selesai'}
				</Button>
			{/if}
			{#if canDelete}
				<Button
					type="button"
					variant="destructive"
					size="sm"
					disabled={busy}
					onclick={() =>
						onRequestDelete({ id: order.id, customer: order.buyerName })}
					aria-label={`Hapus pesanan ${order.buyerName}`}
				>
					<IconTrash /> Hapus
				</Button>
			{/if}
		</div>
	{/if}
</li>
