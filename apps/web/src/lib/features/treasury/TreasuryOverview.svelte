<script lang="ts">
	import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
	import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
	import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatRupiah, formatWibShortDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import type { DayOfWeek, TreasurySummary } from './types.js';

	const DAY_OPTIONS: { value: DayOfWeek; label: string }[] = [
		{ value: 'monday', label: 'Senin' },
		{ value: 'tuesday', label: 'Selasa' },
		{ value: 'wednesday', label: 'Rabu' },
		{ value: 'thursday', label: 'Kamis' },
		{ value: 'friday', label: 'Jumat' },
		{ value: 'saturday', label: 'Sabtu' },
		{ value: 'sunday', label: 'Minggu' },
	];

	let {
		refreshKey = 0,
		onUpdated,
	}: { refreshKey?: number; onUpdated?: () => void } = $props();

	const auth = getAuthContext();

	let summary = $state<TreasurySummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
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
			const response = await api.treasury.summary.get();
			summary = unwrapApi(response).data as TreasurySummary;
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
			onUpdated?.();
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

	$effect(() => {
		void refreshKey;
		void load();
	});
</script>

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
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<Skeleton class="h-22 w-full rounded-xl" />
		<Skeleton class="h-22 w-full rounded-xl" />
		<Skeleton class="h-22 w-full rounded-xl" />
		<Skeleton class="h-22 w-full rounded-xl" />
	</div>
{:else if summary}
	<div class="flex flex-col gap-3">
		<div class="anim-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<div
				class="border flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4"
			>
				<div class="min-w-0">
					<p class="text-muted-foreground text-xs font-medium">Saldo Kelas</p>
					<p
						class="font-display mt-1 truncate text-2xl font-semibold text-brand-ink tabular-nums"
					>
						{formatRupiah(summary.balance)}
					</p>
				</div>
				<IconWallet
					class="size-5 shrink-0 text-brand-ink/80"
					stroke={2}
					aria-hidden="true"
				/>
			</div>

			<div
				class="border flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4"
			>
				<div class="min-w-0">
					<p class="text-muted-foreground text-xs font-medium">
						Total Pemasukan
					</p>
					<p
						class="font-display mt-1 truncate text-2xl font-semibold text-success-ink tabular-nums"
					>
						{formatRupiah(summary.totalIncome)}
					</p>
				</div>
				<IconArrowDownLeft
					class="size-5 shrink-0 text-success-ink/80"
					stroke={2}
					aria-hidden="true"
				/>
			</div>

			<div
				class="border flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4"
			>
				<div class="min-w-0">
					<p class="text-muted-foreground text-xs font-medium">
						Total Pengeluaran
					</p>
					<p
						class="font-display mt-1 truncate text-2xl font-semibold text-danger-ink tabular-nums"
					>
						{formatRupiah(summary.totalExpense)}
					</p>
				</div>
				<IconArrowUpRight
					class="size-5 shrink-0 text-danger-ink/80"
					stroke={2}
					aria-hidden="true"
				/>
			</div>

			<div
				class="border flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4"
			>
				<div class="min-w-0">
					<p class="text-muted-foreground text-xs font-medium">
						Iuran Mingguan
					</p>
					<p
						class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
					>
						{formatRupiah(summary.weeklyFee)}
					</p>
				</div>
				<IconCoins
					class="size-5 shrink-0 text-muted-foreground"
					stroke={2}
					aria-hidden="true"
				/>
			</div>
		</div>

		<div
			class="border flex flex-wrap items-center justify-between gap-3 rounded-2xl border-border bg-card px-4 py-3"
		>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
				<span class="font-semibold text-foreground">
					Minggu {summary.currentWeek.week} ({formatWibShortDate(
						summary.currentWeek.kasDate,
					)})
				</span>
				<span class="text-xs font-medium text-muted-foreground tabular-nums">
					<span class="text-success-ink"
						>{summary.currentWeek.paidCount} lunas</span
					>
					·
					<span class="text-warning-ink"
						>{summary.currentWeek.partialCount} cicil</span
					>
					·
					<span>{summary.currentWeek.unpaidCount} belum</span>
				</span>
			</div>

			{#if canUpdateSettings}
				<Button variant="outline" size="sm" onclick={openSettings}>
					<IconSettings data-icon="inline-start" />
					Atur Kas
				</Button>
			{/if}
		</div>
	</div>
{/if}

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
						Iuran Mingguan
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<div class="relative">
						<span
							class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground select-none"
							aria-hidden="true"
						>
							Rp
						</span>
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
							class="pl-9"
							required
						/>
					</div>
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
