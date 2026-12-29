<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type {
		DayOfWeek,
		TreasurySummary,
	} from '#lib/features/treasury/types.js';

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
		open = $bindable(false),
		summary,
		onSaved,
	}: {
		open: boolean;
		summary: TreasurySummary | null;
		onSaved: () => void;
	} = $props();

	let weeklyFee = $state('0');
	let startDate = $state('');
	let kasDay = $state<DayOfWeek>('friday');
	let saving = $state(false);

	$effect(() => {
		if (open && summary) {
			weeklyFee = String(summary.weeklyFee);
			startDate = summary.startDate;
			kasDay = summary.kasDay;
		}
	});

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
			open = false;
			onSaved();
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
</script>

<Dialog.Root bind:open>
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
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
