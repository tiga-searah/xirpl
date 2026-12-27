<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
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

	let summary = $state<TreasurySummary | null>(null);
	let recentTx = $state<TreasuryTransaction[]>([]);
	let debtors = $state<DebtorRow[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let selectedTx = $state<TreasuryTransaction | null>(null);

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
				api.treasury.transactions.get({ query: { page: 1, limit: 5 } }),
				api.treasury.dues.get({ query: { month: currentMonth } }),
			]);
			summary = unwrapApi(sumRes).data as TreasurySummary;
			recentTx = unwrapApi(txRes).data as TreasuryTransaction[];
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
		<div class="flex items-center gap-2">
			{#if canUpdateSettings && summary}
				<Button variant="outline" size="sm" onclick={openSettings}>
					<IconSettings data-icon="inline-start" />
					Atur Kas
				</Button>
			{/if}
			<Button
				variant="outline"
				size="sm"
				href="/api/treasury/export"
				target="_blank"
				rel="noreferrer"
			>
				<IconDownload data-icon="inline-start" />
				Unduh XLSX
			</Button>
		</div>
	</PageHero>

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
		<!-- Hero balance + income/spending row -->
		<section class="grid gap-4 lg:grid-cols-12">
			<div
				class="relative overflow-hidden rounded-3xl border border-brand/25 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--brand-soft)_85%,var(--card))_0%,var(--brand-soft)_100%)] p-6 text-foreground shadow-sm lg:col-span-6 dark:border-transparent dark:bg-[linear-gradient(135deg,var(--brand-ledge)_0%,color-mix(in_srgb,var(--brand-ledge)_65%,#0f172a)_100%)] dark:text-white dark:shadow-md"
			>
				<!-- Subtle horizontal sheen bands inspired by modern wallet cards -->
				<div
					class="pointer-events-none absolute inset-x-0 top-1/4 h-12 bg-white/35 dark:bg-white/5"
					aria-hidden="true"
				></div>
				<div
					class="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-white/25 dark:bg-white/4"
					aria-hidden="true"
				></div>
				<div
					class="pointer-events-none absolute -right-10 -bottom-12 size-48 rounded-full bg-brand/10 dark:bg-white/8"
					aria-hidden="true"
				></div>
				<IconWallet
					class="pointer-events-none absolute right-5 bottom-5 size-24 text-brand-ink/18 sm:size-28 dark:text-white/18"
					stroke={1.4}
					aria-hidden="true"
				/>

				<div class="relative z-10 flex h-full flex-col justify-between gap-5">
					<div>
						<p
							class="text-sm font-medium text-foreground/75 dark:text-white/80"
						>
							Saldo Kelas
						</p>
						<p
							class="font-display mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl xl:text-5xl"
						>
							{formatRupiah(summary.balance)}
						</p>
						<p
							class="mt-2 text-xs font-medium text-foreground/70 tabular-nums dark:text-white/75"
						>
							Minggu {summary.currentWeek.week} ({formatWibShortDate(
								summary.currentWeek.kasDate,
							)}) · {summary.currentWeek.paidCount} lunas ·
							{summary.currentWeek.unpaidCount} belum
						</p>
					</div>

					<!-- Mobile inline income/spending -->
					<div
						class="grid grid-cols-2 gap-3 rounded-2xl border border-foreground/8 bg-white/55 p-3 backdrop-blur-xs lg:hidden dark:border-transparent dark:bg-black/20"
					>
						<div class="min-w-0">
							<p
								class="flex items-center gap-1 text-xs text-foreground/70 dark:text-white/75"
							>
								<IconArrowDownLeft class="size-3.5" stroke={2.5} />
								Pemasukan
							</p>
							<p class="mt-0.5 truncate text-sm font-semibold tabular-nums">
								{formatRupiah(summary.totalIncome)}
							</p>
						</div>
						<div
							class="min-w-0 border-l border-foreground/12 pl-3 dark:border-white/15"
						>
							<p
								class="flex items-center gap-1 text-xs text-foreground/70 dark:text-white/75"
							>
								<IconArrowUpRight class="size-3.5" stroke={2.5} />
								Pengeluaran
							</p>
							<p class="mt-0.5 truncate text-sm font-semibold tabular-nums">
								{formatRupiah(summary.totalExpense)}
							</p>
						</div>
					</div>
				</div>
			</div>

			<!-- Desktop separate Pemasukan card -->
			<div
				class="hidden flex-col justify-between rounded-3xl border border-success/20 bg-success-soft/75 p-5 shadow-sm lg:col-span-3 lg:flex dark:bg-success-soft/35 dark:shadow-none"
			>
				<div>
					<p class="text-sm font-medium text-success-ink/80">Pemasukan</p>
					<p
						class="font-display mt-2 truncate text-2xl font-bold text-success-ink tabular-nums xl:text-3xl"
					>
						{formatRupiah(summary.totalIncome)}
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between">
					<span
						class="flex size-10 items-center justify-center rounded-xl bg-background/85 text-success-ink shadow-xs"
						aria-hidden="true"
					>
						<IconArrowDownLeft class="size-5" stroke={2} />
					</span>
					<span class="text-xs font-medium text-success-ink/75">
						Total masuk
					</span>
				</div>
			</div>

			<!-- Desktop separate Pengeluaran card -->
			<div
				class="hidden flex-col justify-between rounded-3xl border border-danger/20 bg-danger-soft/75 p-5 shadow-sm lg:col-span-3 lg:flex dark:bg-danger-soft/35 dark:shadow-none"
			>
				<div>
					<p class="text-sm font-medium text-danger-ink/80">Pengeluaran</p>
					<p
						class="font-display mt-2 truncate text-2xl font-bold text-danger-ink tabular-nums xl:text-3xl"
					>
						{formatRupiah(summary.totalExpense)}
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between">
					<span
						class="flex size-10 items-center justify-center rounded-xl bg-background/85 text-danger-ink shadow-xs"
						aria-hidden="true"
					>
						<IconArrowUpRight class="size-5" stroke={2} />
					</span>
					<span class="text-xs font-medium text-danger-ink/75">
						Total keluar
					</span>
				</div>
			</div>
		</section>

		<!-- 2 card buttons -->
		<section class="grid gap-4 sm:grid-cols-2">
			<a
				href="/treasury/ledger"
				class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl border-brand/45 bg-[linear-gradient(135deg,var(--brand-soft)_0%,var(--card)_100%)] p-5 [--ledge-color:color-mix(in_srgb,var(--brand)_45%,var(--ledge))] hover:border-brand/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<IconBook2
					class="pointer-events-none absolute -right-4 -bottom-4 size-28 text-brand/12 transition-transform duration-300 group-hover:scale-110"
					stroke={1.3}
					aria-hidden="true"
				/>
				<div class="relative z-10 flex flex-col gap-3">
					<span
						class="flex size-10 items-center justify-center rounded-full bg-brand text-brand-fg shadow-sm"
						aria-hidden="true"
					>
						<IconBook2 class="size-5" stroke={2} />
					</span>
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
				<IconGridDots
					class="pointer-events-none absolute -right-4 -bottom-4 size-28 text-warning-ink/12 transition-transform duration-300 group-hover:scale-110"
					stroke={1.3}
					aria-hidden="true"
				/>
				<div class="relative z-10 flex flex-col gap-3">
					<span
						class="flex size-10 items-center justify-center rounded-full bg-warning text-warning-fg shadow-sm"
						aria-hidden="true"
					>
						<IconGridDots class="size-5" stroke={2} />
					</span>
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
