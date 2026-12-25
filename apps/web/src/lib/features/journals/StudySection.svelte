<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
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

<section class="py-8">
	<h2 class="mb-4 flex items-center gap-2.5">
		<IconNotebook class="size-6 shrink-0 text-amber-500" stroke={2} />
		<span class="font-display text-xl font-semibold text-foreground">
			Gemar Belajar
		</span>
		<InfoHint
			label="Gemar Belajar"
			text="Catat topik, media belajar, durasi, serta bukti mulai dan selesai untuk mendapatkan poin belajar."
		/>
		{#if performed !== null}
			<span
				class="bg-success-soft text-success-ink inline-flex size-5 shrink-0 items-center justify-center rounded-full"
			>
				<IconCheck class="size-3.5" stroke={3} />
				<span class="sr-only">Selesai</span>
			</span>
		{/if}
	</h2>

	<div class="flex flex-col gap-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="text-sm font-medium text-foreground">
				Apakah kamu belajar hari ini?
			</p>
			<fieldset
				aria-label="Apakah kamu belajar hari ini?"
				class="border-border flex shrink-0 overflow-hidden rounded-lg border"
			>
				{#each ['yes', 'no'] as const as choice (choice)}
					<button
						type="button"
						disabled={!journal.isEditable}
						aria-pressed={performed === choice}
						onclick={() => {
							performed = performed === choice ? null : choice;
						}}
						class={cn(
							'px-3 py-1.5 text-xs font-semibold transition-colors',
							choice === 'yes' && 'border-border border-r',
							journal.isEditable
								? 'cursor-pointer'
								: 'cursor-not-allowed opacity-60',
							performed === choice &&
								choice === 'yes' &&
								'bg-emerald-500 text-white',
							performed === choice &&
								choice === 'no' &&
								'bg-muted-foreground text-white',
							performed !== choice &&
								'bg-transparent text-muted-foreground hover:bg-secondary',
						)}
					>
						{choice === 'yes' ? 'Ya' : 'Tidak'}
					</button>
				{/each}
			</fieldset>
		</div>

		{#if performed !== null}
			<Field.FieldGroup>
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
					<div class="grid gap-4 sm:grid-cols-2">
						<Field.Field>
							<Field.FieldLabel for="study-topic">
								Kamu belajar tentang apa?
							</Field.FieldLabel>
							<Input
								id="study-topic"
								placeholder="Contoh: struktur data - linked list"
								disabled={!journal.isEditable}
								bind:value={topic}
							/>
						</Field.Field>

						<Field.Field>
							<Field.FieldLabel for="study-media">
								Kamu belajar pakai media apa?
							</Field.FieldLabel>
							<Input
								id="study-media"
								placeholder="Contoh: buku paket, video YouTube"
								disabled={!journal.isEditable}
								bind:value={media}
							/>
						</Field.Field>
					</div>

					<div class="grid gap-4 sm:grid-cols-2">
						<ProofUploadField
							id="study-proof-start"
							label="Mana bukti kamu mulai belajar?"
							value={startProofUrl}
							disabled={!journal.isEditable}
							onChange={(key) => (startProofUrl = key)}
						/>
						<ProofUploadField
							id="study-proof-finish"
							label="Mana bukti kamu selesai belajar?"
							value={finishProofUrl}
							disabled={!journal.isEditable}
							onChange={(key) => (finishProofUrl = key)}
						/>
					</div>

					<Field.Field class="sm:max-w-52">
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
				{/if}
			</Field.FieldGroup>
		{/if}
	</div>

	{#if journal.isEditable &&
		(performed !== null || journal.studyEntry !== null)}
		<div class="mt-5 flex justify-end">
			<Button disabled={saving} onclick={() => void handleSave()}>
				{#if saving}
					<Spinner data-icon="inline-start" />
					Menyimpan...
				{:else}
					<IconCheck data-icon="inline-start" stroke={2.5} />
					Simpan
				{/if}
			</Button>
		</div>
	{/if}
</section>
