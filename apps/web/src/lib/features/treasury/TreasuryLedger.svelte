<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import SwipeToConfirm from '#lib/components/shared/SwipeToConfirm.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import LedgerTransactionDialog from './LedgerTransactionDialog.svelte';
	import TransactionDetailDialog from './TransactionDetailDialog.svelte';
	import type { SimpleStudent, TreasuryTransaction } from './types.js';

	let {
		refreshKey = 0,
		typeFilter = 'all',
		incomeSourceFilter = 'all',
		fromDate,
		toDate,
		onUpdated,
	}: {
		refreshKey?: number;
		typeFilter?: string;
		incomeSourceFilter?: string;
		fromDate?: string;
		toDate?: string;
		onUpdated?: () => void;
	} = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();
	const todayWib = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 10);

	let transactions = $state<TreasuryTransaction[]>([]);
	let students = $state<SimpleStudent[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	const monthFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		month: 'long',
		year: 'numeric',
	});
	const weekdayFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		weekday: 'long',
	});
	const dayDateFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	function toDateKey(value: Date | string) {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	let groupedMonths = $derived.by(() => {
		const monthMap = new Map<
			string,
			{
				key: string;
				label: string;
				income: number;
				expense: number;
				days: Map<
					string,
					{
						dateKey: string;
						weekday: string;
						dateLabel: string;
						items: TreasuryTransaction[];
					}
				>;
			}
		>();

		const sorted = [...transactions].sort((a, b) =>
			toDateKey(b.transactionDate).localeCompare(toDateKey(a.transactionDate)),
		);

		for (const tx of sorted) {
			const dateKey = toDateKey(tx.transactionDate);
			const monthKey = dateKey.slice(0, 7);
			const refDate = new Date(`${dateKey}T12:00:00+07:00`);

			let monthGroup = monthMap.get(monthKey);
			if (!monthGroup) {
				monthGroup = {
					key: monthKey,
					label: Number.isNaN(refDate.getTime())
						? monthKey
						: monthFormatter.format(refDate),
					income: 0,
					expense: 0,
					days: new Map(),
				};
				monthMap.set(monthKey, monthGroup);
			}

			if (tx.type === 'income') {
				monthGroup.income += tx.amount;
			} else {
				monthGroup.expense += tx.amount;
			}

			let dayGroup = monthGroup.days.get(dateKey);
			if (!dayGroup) {
				dayGroup = {
					dateKey,
					weekday: Number.isNaN(refDate.getTime())
						? ''
						: weekdayFormatter.format(refDate),
					dateLabel: Number.isNaN(refDate.getTime())
						? dateKey
						: dayDateFormatter.format(refDate),
					items: [],
				};
				monthGroup.days.set(dateKey, dayGroup);
			}
			dayGroup.items.push(tx);
		}

		return [...monthMap.values()].map((m) => ({
			...m,
			days: [...m.days.values()],
		}));
	});

	let createOpen = $state(false);
	let txType = $state<'income' | 'expense'>('income');
	let incomeSource = $state<'dues' | 'external'>('dues');
	let title = $state('');
	let amount = $state('5000');
	let userId = $state('');
	let transactionDate = $state(todayWib);
	let description = $state('');
	let saving = $state(false);
	let deletingId = $state<string | null>(null);
	let selectedTx = $state<TreasuryTransaction | null>(null);
	let deleteTarget = $state<TreasuryTransaction | null>(null);

	let isDuesIncome = $derived(txType === 'income' && incomeSource === 'dues');

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'treasury.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'treasury.delete'),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.treasury.transactions.get({
				query: {
					page: 1,
					limit: 100,
					...(typeFilter !== 'all'
						? { type: typeFilter as 'income' | 'expense' }
						: {}),
					...(typeFilter !== 'expense' && incomeSourceFilter !== 'all'
						? { incomeSource: incomeSourceFilter as 'dues' | 'external' }
						: {}),
					...(fromDate ? { from: fromDate } : {}),
					...(toDate ? { to: toDate } : {}),
				},
			});
			transactions = unwrapApi(response).data as TreasuryTransaction[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Buku kas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	let currentBalance = $state<number | null>(null);

	async function openCreate() {
		txType = 'income';
		incomeSource = 'dues';
		title = '';
		amount = '5000';
		userId = '';
		transactionDate = todayWib;
		description = '';
		createOpen = true;
		void api.treasury.summary
			.get()
			.then((res) => {
				const data = unwrapApi(res).data as { balance: number };
				currentBalance = data.balance;
			})
			.catch(() => {
				currentBalance = null;
			});
		if (students.length === 0) {
			try {
				const response = await api.users.get({
					query: { limit: 100, role: 'student' },
				});
				students = unwrapApi(response).data as SimpleStudent[];
			} catch {
				students = [];
			}
		}
	}

	let expenseAmount = $derived(Number(amount) || 0);
	let remainingBalance = $derived(
		currentBalance !== null ? currentBalance - expenseAmount : null,
	);
	let isInsufficientBalance = $derived(
		txType === 'expense' && remainingBalance !== null && remainingBalance < 0,
	);
	let canSubmitExpense = $derived(
		title.trim().length > 0 && expenseAmount > 0 && !isInsufficientBalance,
	);
	let formattedAmount = $derived(
		amount ? Number(amount).toLocaleString('id-ID') : '',
	);

	function handleAmountInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const digits = input.value.replace(/\D/g, '');
		amount = digits;
		input.value = digits ? Number(digits).toLocaleString('id-ID') : '';
	}

	async function saveTransaction() {
		if (isDuesIncome) {
			if (!userId) {
				toast.error('Pilih siswa untuk pemasukan dari kas.');
				return;
			}
		} else if (!title.trim()) {
			toast.error('Judul wajib diisi.');
			return;
		}
		if (expenseAmount <= 0) {
			toast.error('Nominal harus lebih dari 0.');
			return;
		}
		if (isInsufficientBalance) {
			toast.error('Saldo kas tidak mencukupi untuk pengeluaran ini.');
			return;
		}
		saving = true;
		try {
			const result = unwrapApi(
				await api.treasury.transactions.post({
					type: txType,
					incomeSource: txType === 'income' ? incomeSource : null,
					amount: Number(amount),
					title: isDuesIncome ? null : title.trim(),
					description: isDuesIncome ? null : description.trim() || null,
					userId: isDuesIncome ? userId : null,
					transactionDate,
				}),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			toast.success('Transaksi kas tercatat.');
			createOpen = false;
			await load();
			onUpdated?.();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Transaksi gagal dicatat.',
			);
		} finally {
			saving = false;
		}
	}

	async function submitTransaction(event: SubmitEvent) {
		event.preventDefault();
		await saveTransaction();
	}

	async function confirmDeleteTx() {
		if (!deleteTarget) return;
		const id = deleteTarget.id;
		deletingId = id;
		try {
			unwrapApi(await api.treasury.transactions({ id }).delete());
			if (selectedTx?.id === id) selectedTx = null;
			deleteTarget = null;
			toast.success('Transaksi dihapus dan alokasi dihitung ulang.');
			await load();
			onUpdated?.();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Transaksi gagal dihapus.',
			);
		} finally {
			deletingId = null;
		}
	}

	$effect(() => {
		void typeFilter;
		void incomeSourceFilter;
		void fromDate;
		void toDate;
		void refreshKey;
		void load();
	});
</script>

<div class="flex flex-col gap-4">
	{#if canCreate}
		<div class="hidden justify-end md:flex">
			<Button onclick={openCreate}>
				<IconPlus data-icon="inline-start" stroke={1.75} />
				Tambah
			</Button>
		</div>
	{/if}

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && transactions.length === 0}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if transactions.length === 0}
		<Empty.Root class="border-y border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Title>Belum ada transaksi</Empty.Title>
				<Empty.Description>
					Riwayat pemasukan dan pengeluaran kas akan muncul di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col gap-8">
			{#each groupedMonths as monthGroup (monthGroup.key)}
				<section class="flex flex-col gap-3">
					<header class="space-y-1">
						<h2
							class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
						>
							{monthGroup.label}
						</h2>
						<p
							class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tabular-nums sm:text-sm"
						>
							<span class="text-muted-foreground">
								Pengeluaran:
								<span class="font-semibold text-foreground">
									-{formatRupiah(monthGroup.expense)}
								</span>
							</span>
							<span class="text-border">|</span>
							<span class="text-muted-foreground">
								Pemasukan:
								<span class="font-semibold text-success-ink">
									{formatRupiah(monthGroup.income)}
								</span>
							</span>
						</p>
					</header>

					<div class="flex flex-col gap-3">
						{#each monthGroup.days as dayGroup (dayGroup.dateKey)}
							<div
								class="overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:shadow-none"
							>
								<div
									class="border-b border-border/70 bg-muted/35 px-4 py-2.5 text-xs font-medium sm:px-5 sm:text-sm"
								>
									<span class="font-semibold text-foreground">
										{dayGroup.weekday}
									</span>
									<span class="ml-1.5 text-muted-foreground tabular-nums">
										{dayGroup.dateLabel}
									</span>
								</div>
								<div class="divide-y divide-border/60">
									{#each dayGroup.items as tx (tx.id)}
										<div
											class="flex items-center gap-2 transition-colors hover:bg-muted/30"
										>
											<button
												type="button"
												onclick={() => (selectedTx = tx)}
												class="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5 sm:py-3.5"
											>
												<div class="flex min-w-0 items-center gap-3">
													<span
														class={cn(
															'flex size-10 shrink-0 items-center justify-center rounded-full',
															tx.type === 'income'
																? 'bg-success-soft text-success-ink'
																: 'bg-danger-soft text-danger-ink',
														)}
														aria-hidden="true"
													>
														{#if tx.type === 'income' &&
															tx.incomeSource === 'dues'}
															<IconCoins class="size-5" stroke={2} />
														{:else if tx.type === 'income'}
															<IconArrowDownLeft class="size-5" stroke={2} />
														{:else}
															<IconArrowUpRight class="size-5" stroke={2} />
														{/if}
													</span>
													<div class="min-w-0">
														<p
															class="truncate text-sm font-semibold text-foreground"
														>
															{tx.title}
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
													{tx.type === 'income' ? '+' : '-'}{formatRupiah(
														tx.amount,
													)}
												</span>
											</button>
											{#if canDelete}
												<Button
													variant="ghost"
													size="icon-sm"
													class="mr-3 shrink-0 sm:mr-4"
													aria-label="Hapus transaksi"
													disabled={deletingId === tx.id}
													onclick={() => (deleteTarget = tx)}
												>
													<IconTrash />
												</Button>
											{/if}
										</div>
									{/each}
								</div>
							</div>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}
</div>

<LedgerTransactionDialog
	bind:open={createOpen}
	bind:txType
	bind:incomeSource
	bind:userId
	bind:title
	bind:amount
	bind:transactionDate
	bind:description
	{students}
	{currentBalance}
	{saving}
	onAmountInput={handleAmountInput}
	onSubmit={submitTransaction}
	onConfirmExpense={saveTransaction}
/>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={openCreate} />
{/if}

<TransactionDetailDialog
	bind:transaction={selectedTx}
	{canDelete}
	deleting={selectedTx !== null && deletingId === selectedTx.id}
	onDelete={() => {
		if (selectedTx) deleteTarget = selectedTx;
	}}
/>

<AlertDialog.Root
	open={deleteTarget !== null}
	onOpenChange={(next) => {
		if (!next && deletingId === null) deleteTarget = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus transaksi?</AlertDialog.Title>
			<AlertDialog.Description>
				{#if deleteTarget}
					Transaksi "{deleteTarget.title}" ({formatRupiah(deleteTarget.amount)})
					akan dihapus permanen. Alokasi iuran mingguan terkait akan dihitung
					ulang.
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingId !== null}>
				Batal
			</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deletingId !== null}
				onclick={confirmDeleteTx}
			>
				{#if deletingId !== null}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
