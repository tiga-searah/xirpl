<script lang="ts">
	import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { SPORT_SUGGESTIONS } from './journal-dates.js';
	import ProofUploadField from './ProofUploadField.svelte';
	import type { JournalDetail } from './types.js';

	let {
		date,
		journal,
		onSaved,
	}: {
		date: string;
		journal: JournalDetail;
		onSaved: (next: JournalDetail) => void;
	} = $props();

	const gamification = getGamificationContext();

	let performed = $state<'yes' | 'no' | null>(null);
	let skipReason = $state('');
	let exerciseType = $state('');
	let intensity = $state<'light' | 'medium' | 'heavy'>('medium');
	let durationMinutes = $state('');
	let proofUrl = $state<string | null>(null);
	let saving = $state(false);

	$effect(() => {
		const entry = journal.exerciseEntry;
		if (!entry) {
			performed = null;
			skipReason = '';
			exerciseType = '';
			intensity = 'medium';
			durationMinutes = '';
			proofUrl = null;
			return;
		}
		performed = entry.performed ? 'yes' : 'no';
		skipReason = entry.skipReason ?? '';
		exerciseType = entry.exerciseType ?? '';
		intensity = entry.intensity ?? 'medium';
		durationMinutes = entry.durationMinutes
			? String(entry.durationMinutes)
			: '';
		proofUrl = entry.proofUrl;
	});

	async function handleSave() {
		if (performed === null && !journal.exerciseEntry) {
			toast.info('Status masih kosong (+0 poin).');
			return;
		}
		saving = true;
		try {
			const response =
				performed === null
					? await api.journals({ date }).exercise.delete()
					: await api.journals({ date }).exercise.put({
							performed: performed === 'yes',
							skipReason: performed === 'no' ? skipReason.trim() || null : null,
							exerciseType:
								performed === 'yes' ? exerciseType.trim() || null : null,
							intensity: performed === 'yes' ? intensity : null,
							durationMinutes:
								performed === 'yes' &&
								durationMinutes.trim() &&
								!Number.isNaN(Number.parseInt(durationMinutes, 10))
									? Number.parseInt(durationMinutes, 10)
									: null,
							proofUrl: performed === 'yes' ? proofUrl : null,
						});
			const updated = unwrapApi(response, (payload) =>
				gamification.enqueue(payload),
			).data as JournalDetail;
			onSaved(updated);
			toast.success(
				performed === null
					? 'Catatan olahraga dikosongkan (+0 poin).'
					: 'Catatan olahraga disimpan.',
			);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menyimpan olahraga.',
			);
		} finally {
			saving = false;
		}
	}
</script>

<Card.Root>
	<Card.Header class="flex flex-row items-center justify-between gap-3">
		<div class="flex items-center gap-2.5">
			<div
				class="bg-success-soft text-success-ink flex size-9 shrink-0 items-center justify-center rounded-xl"
			>
				<IconBarbell class="size-5" stroke={2} />
			</div>
			<div>
				<Card.Title class="font-display text-lg font-bold">Olahraga</Card.Title>
				<Card.Description>
					Catat aktivitas fisik, intensitas, durasi, dan foto bukti.
				</Card.Description>
			</div>
		</div>
		<Badge variant="secondary" class="shrink-0 tabular-nums">
			{journal.breakdown.exercise} poin
		</Badge>
	</Card.Header>

	<Card.Content>
		<Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel>Status hari ini</Field.FieldLabel>
				<ToggleGroup.Root
					type="single"
					value={performed ?? ''}
					spacing={2}
					disabled={!journal.isEditable}
					onValueChange={(value) => {
						performed = value === 'yes' || value === 'no' ? value : null;
					}}
				>
					<ToggleGroup.Item value="yes" class="flex-1">
						Ya, berolahraga
					</ToggleGroup.Item>
					<ToggleGroup.Item value="no" class="flex-1">
						Tidak sempat
					</ToggleGroup.Item>
				</ToggleGroup.Root>
				{#if journal.isEditable}
					<Field.FieldDescription>
						{performed === null
							? 'Belum diisi (+0 poin).'
							: 'Klik ulang pilihan aktif untuk mengosongkan (+0 poin).'}
					</Field.FieldDescription>
				{/if}
			</Field.Field>

			{#if performed === null}
				<p class="text-muted-foreground text-sm">
					Status belum dipilih. Modul ini bernilai 0 poin.
				</p>
			{:else if performed === 'no'}
				<Field.Field>
					<Field.FieldLabel for="exercise-skip-reason">
						Alasan tidak berolahraga
					</Field.FieldLabel>
					<Textarea
						id="exercise-skip-reason"
						placeholder="Contoh: Sedang kurang sehat atau cuaca hujan."
						rows={3}
						disabled={!journal.isEditable}
						bind:value={skipReason}
					/>
				</Field.Field>
			{:else}
				<Field.Field>
					<Field.FieldLabel for="exercise-type">
						Jenis olahraga
					</Field.FieldLabel>
					<Input
						id="exercise-type"
						placeholder="Contoh: Lari / Jogging"
						disabled={!journal.isEditable}
						bind:value={exerciseType}
					/>
					{#if journal.isEditable}
						<div class="flex flex-wrap gap-1.5 pt-1">
							{#each SPORT_SUGGESTIONS as sport (sport)}
								<Button
									type="button"
									variant="outline"
									size="xs"
									onclick={() => (exerciseType = sport)}
								>
									{sport}
								</Button>
							{/each}
						</div>
					{/if}
				</Field.Field>

				<div class="grid gap-4 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel>Intensitas</Field.FieldLabel>
						<ToggleGroup.Root
							type="single"
							value={intensity}
							spacing={2}
							disabled={!journal.isEditable}
							onValueChange={(value) => {
								if (
									value === 'light' ||
									value === 'medium' ||
									value === 'heavy'
								) {
									intensity = value;
								}
							}}
						>
							<ToggleGroup.Item value="light" class="flex-1">
								Ringan
							</ToggleGroup.Item>
							<ToggleGroup.Item value="medium" class="flex-1">
								Sedang
							</ToggleGroup.Item>
							<ToggleGroup.Item value="heavy" class="flex-1">
								Berat
							</ToggleGroup.Item>
						</ToggleGroup.Root>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="exercise-duration">
							Durasi (menit)
						</Field.FieldLabel>
						<Input
							id="exercise-duration"
							type="number"
							min="1"
							max="1440"
							placeholder="30"
							disabled={!journal.isEditable}
							bind:value={durationMinutes}
						/>
					</Field.Field>
				</div>

				<ProofUploadField
					id="exercise-proof"
					label="Foto bukti olahraga"
					value={proofUrl}
					disabled={!journal.isEditable}
					onChange={(key) => (proofUrl = key)}
				/>
			{/if}
		</Field.FieldGroup>
	</Card.Content>

	{#if journal.isEditable}
		<Card.Footer class="justify-end">
			<Button disabled={saving} onclick={() => void handleSave()}>
				{#if saving}
					<Spinner data-icon="inline-start" />
					Menyimpan...
				{:else}
					<IconCheck data-icon="inline-start" stroke={2.5} />
					Simpan
				{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
