<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';

	type TargetModule = 'all' | 'journal' | 'checkin' | 'assignment';

	const MODULE_LABELS: Record<TargetModule, string> = {
		all: 'Semua Modul',
		journal: 'Jurnal',
		checkin: 'Absen',
		assignment: 'Tugas',
	};

	let {
		open = $bindable(false),
		onCreated,
	}: {
		open: boolean;
		onCreated: () => void;
	} = $props();

	let name = $state('');
	let description = $state('');
	let multiplier = $state('2');
	let targetModule = $state<TargetModule>('all');
	let startsAt = $state('');
	let endsAt = $state('');
	let saving = $state(false);

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.events.post({
					name: name.trim(),
					description: description.trim() || null,
					multiplier: Number(multiplier),
					targetModule,
					startsAt: new Date(`${startsAt}:00+07:00`),
					endsAt: new Date(`${endsAt}:00+07:00`),
				}),
			);
			toast.success('Event XP berhasil dibuat.');
			open = false;
			name = '';
			description = '';
			multiplier = '2';
			targetModule = 'all';
			startsAt = '';
			endsAt = '';
			onCreated();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Event gagal dibuat.',
			);
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Buat Event XP Baru</Dialog.Title>
			<Dialog.Description>
				Tentukan pengali XP, modul target, dan rentang waktu WIB.
			</Dialog.Description>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={handleCreate}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="ev-name">
						Nama Event
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input id="ev-name" bind:value={name} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-desc">
						Deskripsi (opsional)
					</Field.FieldLabel>
					<Textarea id="ev-desc" bind:value={description} rows={2} />
				</Field.Field>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="ev-mult">
							Multiplier XP
							<span class="text-destructive" aria-hidden="true">*</span>
						</Field.FieldLabel>
						<Input
							id="ev-mult"
							type="number"
							min={0.1}
							max={10}
							step="0.1"
							bind:value={multiplier}
							required
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="ev-mod">Modul</Field.FieldLabel>
						<Select.Root type="single" bind:value={targetModule}>
							<Select.Trigger id="ev-mod" class="w-full">
								{MODULE_LABELS[targetModule]}
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each Object.entries(MODULE_LABELS) as [key, label] (key)}
										<Select.Item value={key}>{label}</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					</Field.Field>
				</div>
				<Field.Field>
					<Field.FieldLabel for="ev-start">Mulai (WIB)</Field.FieldLabel>
					<DateTimePicker
						id="ev-start"
						bind:value={startsAt}
						clearable={false}
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-end">Selesai (WIB)</Field.FieldLabel>
					<DateTimePicker id="ev-end" bind:value={endsAt} clearable={false} />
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
					Buat
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
