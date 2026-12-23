<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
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
	let topic = $state('');
	let media = $state('');
	let durationMinutes = $state('');
	let startProofUrl = $state<string | null>(null);
	let finishProofUrl = $state<string | null>(null);
	let saving = $state(false);

	$effect(() => {
		const entry = journal.studyEntry;
		if (!entry) {
			performed = null;
			skipReason = '';
			topic = '';
			media = '';
			durationMinutes = '';
			startProofUrl = null;
			finishProofUrl = null;
			return;
		}
		performed = entry.performed ? 'yes' : 'no';
		skipReason = entry.skipReason ?? '';
		topic = entry.topic ?? '';
		media = entry.media ?? '';
		durationMinutes = entry.durationMinutes
			? String(entry.durationMinutes)
			: '';
		startProofUrl = entry.startProofUrl;
		finishProofUrl = entry.finishProofUrl;
	});

	async function handleSave() {
		if (performed === null && !journal.studyEntry) {
			toast.info('Status masih kosong (+0 poin).');
			return;
		}
		saving = true;
		try {
			const response =
				performed === null
					? await api.journals({ date }).study.delete()
					: await api.journals({ date }).study.put({
							performed: performed === 'yes',
							skipReason: performed === 'no' ? skipReason.trim() || null : null,
							topic: performed === 'yes' ? topic.trim() || null : null,
							media: performed === 'yes' ? media.trim() || null : null,
							durationMinutes:
								performed === 'yes' &&
								durationMinutes.trim() &&
								!Number.isNaN(Number.parseInt(durationMinutes, 10))
									? Number.parseInt(durationMinutes, 10)
									: null,
							startProofUrl: performed === 'yes' ? startProofUrl : null,
							finishProofUrl: performed === 'yes' ? finishProofUrl : null,
						});
			const updated = unwrapApi(response, (payload) =>
				gamification.enqueue(payload),
			).data as JournalDetail;
			onSaved(updated);
			toast.success(
				performed === null
					? 'Catatan belajar dikosongkan (+0 poin).'
					: 'Catatan belajar disimpan.',
			);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menyimpan belajar.',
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
				class="bg-warning-soft text-warning-ink flex size-9 shrink-0 items-center justify-center rounded-xl"
			>
				<IconNotebook class="size-5" stroke={2} />
			</div>
			<div>
				<Card.Title class="font-display text-lg font-bold">Belajar</Card.Title>
				<Card.Description>
					Catat topik, media belajar, durasi, serta bukti mulai dan selesai.
				</Card.Description>
			</div>
		</div>
		<Badge variant="secondary" class="shrink-0 tabular-nums">
			{journal.breakdown.study} poin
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
						Ya, belajar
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
					<Field.FieldLabel for="study-skip-reason">
						Alasan tidak belajar
					</Field.FieldLabel>
					<Textarea
						id="study-skip-reason"
						placeholder="Contoh: Ada kegiatan sekolah sampai malam."
						rows={3}
						disabled={!journal.isEditable}
						bind:value={skipReason}
					/>
				</Field.Field>
			{:else}
				<Field.Field>
					<Field.FieldLabel for="study-topic">
						Materi / topik yang dipelajari
					</Field.FieldLabel>
					<Input
						id="study-topic"
						placeholder="Contoh: Svelte 5 Runes & ElysiaJS"
						disabled={!journal.isEditable}
						bind:value={topic}
					/>
				</Field.Field>

				<div class="grid gap-4 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="study-media">
							Media / sumber
						</Field.FieldLabel>
						<Input
							id="study-media"
							placeholder="Contoh: Dokumentasi, YouTube, buku"
							disabled={!journal.isEditable}
							bind:value={media}
						/>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="study-duration">
							Durasi (menit)
						</Field.FieldLabel>
						<Input
							id="study-duration"
							type="number"
							min="1"
							max="1440"
							placeholder="45"
							disabled={!journal.isEditable}
							bind:value={durationMinutes}
						/>
					</Field.Field>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<ProofUploadField
						id="study-proof-start"
						label="Foto mulai belajar"
						value={startProofUrl}
						disabled={!journal.isEditable}
						onChange={(key) => (startProofUrl = key)}
					/>
					<ProofUploadField
						id="study-proof-finish"
						label="Foto selesai belajar"
						value={finishProofUrl}
						disabled={!journal.isEditable}
						onChange={(key) => (finishProofUrl = key)}
					/>
				</div>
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
