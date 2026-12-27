<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import type { TreasuryTransaction } from './types.js';

	let {
		transaction = $bindable<TreasuryTransaction | null>(null),
		canDelete = false,
		deleting = false,
		onDelete,
	}: {
		transaction: TreasuryTransaction | null;
		canDelete?: boolean;
		deleting?: boolean;
		onDelete?: (id: string) => void;
	} = $props();

	const dateFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	});
	const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});

	function formatFullDate(value: Date | string) {
		const dateKey =
			typeof value === 'string'
				? value.slice(0, 10)
				: new Date(value.getTime() + 7 * 60 * 60 * 1000)
						.toISOString()
						.slice(0, 10);
		const parsed = new Date(`${dateKey}T12:00:00+07:00`);
		return Number.isNaN(parsed.getTime())
			? dateKey
			: dateFormatter.format(parsed);
	}

	function formatCreatedAt(value: Date | string) {
		const parsed = value instanceof Date ? value : new Date(value);
		return Number.isNaN(parsed.getTime())
			? ''
			: `${dateTimeFormatter.format(parsed)} WIB`;
	}

	let open = $derived(transaction !== null);
	let typeLabel = $derived(
		transaction
			? transaction.type === 'income'
				? transaction.incomeSource === 'dues'
					? 'Pemasukan · Dari Kas'
					: 'Pemasukan · Dari Luar'
				: 'Pengeluaran'
			: '',
	);
</script>

<Dialog.Root
	{open}
	onOpenChange={(next) => {
		if (!next) transaction = null;
	}}
>
	<Dialog.Content class="sm:max-w-md">
		{#if transaction}
			<Dialog.Header>
				<div class="flex items-center gap-3">
					<span
						class={cn(
							'flex size-10 shrink-0 items-center justify-center rounded-full',
							transaction.type === 'income'
								? 'bg-success-soft text-success-ink'
								: 'bg-danger-soft text-danger-ink',
						)}
						aria-hidden="true"
					>
						{#if transaction.type === 'income' &&
							transaction.incomeSource === 'dues'}
							<IconCoins class="size-5" stroke={2} />
						{:else if transaction.type === 'income'}
							<IconArrowDownLeft class="size-5" stroke={2} />
						{:else}
							<IconArrowUpRight class="size-5" stroke={2} />
						{/if}
					</span>
					<div class="min-w-0">
						<Dialog.Description class="text-xs font-medium">
							{typeLabel}
						</Dialog.Description>
						<Dialog.Title class="truncate text-base sm:text-lg">
							{transaction.title}
						</Dialog.Title>
					</div>
				</div>
			</Dialog.Header>

			<div class="rounded-2xl border border-border bg-muted/35 px-4 py-3">
				<p class="text-muted-foreground text-xs font-medium">Nominal</p>
				<p
					class={cn(
						'font-display mt-0.5 text-2xl font-bold tabular-nums',
						transaction.type === 'income'
							? 'text-success-ink'
							: 'text-foreground',
					)}
				>
					{transaction.type === 'income' ? '+' : '-'}{formatRupiah(
						transaction.amount,
					)}
				</p>
			</div>

			<dl class="divide-y divide-border/60 text-sm">
				<div class="flex items-start justify-between gap-4 py-2.5">
					<dt class="text-muted-foreground shrink-0">Tanggal</dt>
					<dd class="text-right font-medium text-foreground">
						{formatFullDate(transaction.transactionDate)}
					</dd>
				</div>
				{#if transaction.student}
					<div class="flex items-center justify-between gap-4 py-2.5">
						<dt class="text-muted-foreground shrink-0">Siswa</dt>
						<dd class="min-w-0">
							<a
								href={`/u/${transaction.student.username}`}
								onclick={() => (transaction = null)}
								class="inline-flex max-w-full items-center gap-2 rounded-full pr-1 font-medium text-foreground transition-colors hover:text-brand-ink hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<UserAvatar
									name={transaction.student.displayName}
									src={transaction.student.avatarUrl}
									size="sm"
									class="size-6 text-[10px]"
								/>
								<span class="truncate">{transaction.student.displayName}</span>
							</a>
						</dd>
					</div>
				{/if}
				{#if transaction.description}
					<div class="flex flex-col gap-1 py-2.5">
						<dt class="text-muted-foreground">Keterangan</dt>
						<dd class="whitespace-pre-wrap text-foreground">
							{transaction.description}
						</dd>
					</div>
				{/if}
				{#if transaction.recorder}
					<div class="flex items-start justify-between gap-4 py-2.5">
						<dt class="text-muted-foreground shrink-0">Dicatat oleh</dt>
						<dd class="text-right font-medium text-foreground">
							{transaction.recorder.displayName}
						</dd>
					</div>
				{/if}
				<div class="flex items-start justify-between gap-4 py-2.5">
					<dt class="text-muted-foreground shrink-0">Waktu catat</dt>
					<dd class="text-right text-foreground tabular-nums">
						{formatCreatedAt(transaction.createdAt)}
					</dd>
				</div>
			</dl>

			<Dialog.Footer class="flex-row justify-between gap-2 sm:justify-end">
				{#if canDelete && onDelete}
					<Button
						type="button"
						variant="destructive"
						disabled={deleting}
						onclick={() => {
							if (transaction) onDelete(transaction.id);
						}}
					>
						<IconTrash data-icon="inline-start" stroke={1.75} />
						Hapus
					</Button>
				{/if}
				<Button
					type="button"
					variant="outline"
					onclick={() => (transaction = null)}
				>
					Tutup
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
