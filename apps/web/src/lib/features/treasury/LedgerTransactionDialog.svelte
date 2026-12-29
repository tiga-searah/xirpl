<script lang="ts">
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import SwipeToConfirm from '#lib/components/shared/SwipeToConfirm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { formatRupiah } from '#lib/utils/format.js';

	interface StudentOption {
		id: string;
		displayName: string;
	}

	let {
		open = $bindable(false),
		txType = $bindable<'income' | 'expense'>('income'),
		incomeSource = $bindable<'dues' | 'external'>('dues'),
		userId = $bindable(''),
		title = $bindable(''),
		amount = $bindable(''),
		transactionDate = $bindable(''),
		description = $bindable(''),
		students,
		currentBalance,
		saving,
		onAmountInput,
		onSubmit,
		onConfirmExpense,
	}: {
		open: boolean;
		txType: 'income' | 'expense';
		incomeSource: 'dues' | 'external';
		userId: string;
		title: string;
		amount: string;
		transactionDate: string;
		description: string;
		students: StudentOption[];
		currentBalance: number | null;
		saving: boolean;
		onAmountInput: (event: Event) => void;
		onSubmit: (event: SubmitEvent) => void;
		onConfirmExpense: () => void;
	} = $props();

	let isDuesIncome = $derived(txType === 'income' && incomeSource === 'dues');
	let formattedAmount = $derived(
		amount ? Number(amount).toLocaleString('id-ID') : '',
	);
	let numericAmount = $derived(Number(amount) || 0);
	let remainingBalance = $derived(
		currentBalance !== null ? currentBalance - numericAmount : null,
	);
	let isInsufficientBalance = $derived(
		remainingBalance !== null && remainingBalance < 0,
	);
	let canSubmitExpense = $derived(
		title.trim().length > 0 &&
			numericAmount > 0 &&
			transactionDate.trim().length > 0 &&
			!isInsufficientBalance,
	);
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Catat Transaksi Kas</Dialog.Title>
			<Dialog.Description>
				Pemasukan dari kas otomatis dialokasikan FIFO ke iuran mingguan siswa.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={onSubmit}>
			<Tabs.Root
				value={txType}
				onValueChange={(value) => {
					if (value === 'income' || value === 'expense') txType = value;
				}}
				class="w-full"
			>
				<Tabs.List class="w-full">
					<Tabs.Trigger value="income" class="flex-1">Pemasukan</Tabs.Trigger>
					<Tabs.Trigger value="expense" class="flex-1">
						Pengeluaran
					</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>

			{#if txType === 'income'}
				<Tabs.Root
					value={incomeSource}
					onValueChange={(value) => {
						if (value === 'dues' || value === 'external') incomeSource = value;
					}}
					class="w-full"
				>
					<Tabs.List class="w-full">
						<Tabs.Trigger value="dues" class="flex-1">Dari Kas</Tabs.Trigger>
						<Tabs.Trigger value="external" class="flex-1">
							Dari Luar
						</Tabs.Trigger>
					</Tabs.List>
				</Tabs.Root>
			{/if}

			<Field.FieldGroup>
				{#if isDuesIncome}
					<Field.Field>
						<Field.FieldLabel for="tx-student">
							Siswa <span class="text-destructive" aria-hidden="true">*</span>
						</Field.FieldLabel>
						<Select.Root type="single" bind:value={userId}>
							<Select.Trigger id="tx-student" class="w-full">
								{students.find((s) => s.id === userId)?.displayName ??
									'Pilih siswa'}
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each students as student (student.id)}
										<Select.Item value={student.id}>
											{student.displayName}
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
						{#if userId}
							<p class="text-muted-foreground text-xs">
								Judul otomatis: Kas Mingguan oleh
								{students.find((s) => s.id === userId)?.displayName}
							</p>
						{/if}
					</Field.Field>
				{:else}
					<Field.Field>
						<Field.FieldLabel for="tx-title">
							Judul <span class="text-destructive" aria-hidden="true">*</span>
						</Field.FieldLabel>
						<Input
							id="tx-title"
							bind:value={title}
							placeholder={txType === 'income'
								? 'Untung bazar kelas'
								: 'Beli spidol & penghapus'}
							required
						/>
					</Field.Field>
				{/if}

				<Field.Field>
					<Field.FieldLabel for="tx-amount">
						Nominal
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
							id="tx-amount"
							type="text"
							inputmode="numeric"
							value={formattedAmount}
							oninput={onAmountInput}
							placeholder="5.000"
							class="pl-9"
							required
						/>
					</div>
					{#if txType === 'expense' &&
						currentBalance !== null &&
						remainingBalance !== null}
						<p
							class={isInsufficientBalance
								? 'text-destructive text-xs font-medium tabular-nums'
								: 'text-muted-foreground text-xs tabular-nums'}
						>
							{#if isInsufficientBalance}
								Saldo kurang {formatRupiah(Math.abs(remainingBalance))}
							{:else}
								Sisa saldo
								<span class="font-semibold text-foreground">
									{formatRupiah(remainingBalance)}
								</span>
							{/if}
						</p>
					{/if}
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="tx-date">
						Tanggal <span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<DatePicker id="tx-date" bind:value={transactionDate} />
				</Field.Field>

				{#if !isDuesIncome}
					<Field.Field>
						<Field.FieldLabel for="tx-desc">Keterangan</Field.FieldLabel>
						<Textarea
							id="tx-desc"
							bind:value={description}
							placeholder="Info tambahan seperti nomor struk belanja, dll."
							rows={2}
						/>
					</Field.Field>
				{/if}
			</Field.FieldGroup>

			<Dialog.Footer>
				{#if txType === 'expense'}
					<SwipeToConfirm
						label={`Geser untuk bayar${numericAmount > 0 ? ` ${formatRupiah(numericAmount)}` : ''}`}
						disabled={!canSubmitExpense}
						loading={saving}
						onConfirm={onConfirmExpense}
					/>
				{:else}
					<Button
						type="button"
						variant="outline"
						disabled={saving}
						onclick={() => (open = false)}
					>
						Batal
					</Button>
					<Button type="submit" disabled={saving}>
						{#if saving}
							<Spinner data-icon="inline-start" />
						{/if}
						Simpan
					</Button>
				{/if}
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
