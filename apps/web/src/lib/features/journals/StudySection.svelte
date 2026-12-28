<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DurationInput from '#lib/components/shared/DurationInput.svelte';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { debounce } from '#lib/utils/debounce.js';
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
	let durationMinutes = $state<string | number | null>('');
	let startProofUrl = $state<string | null>(null);
	let finishProofUrl = $state<string | null>(null);
	let saving = $state(false);
	let lastSavedSignature = '';
	let lastHydratedDate = '';
	let saveSeq = 0;

	function parseDuration(value: string | number | null | undefined) {
		const raw = String(value ?? '').trim();
		if (!raw) return null;
		const parsed = Number.parseInt(raw, 10);
		return Number.isNaN(parsed) ? null : parsed;
	}

	function currentSignature() {
		return JSON.stringify({
			performed,
			skipReason: performed === 'no' ? skipReason.trim() || null : null,
			topic: performed === 'yes' ? topic.trim() || null : null,
			media: performed === 'yes' ? media.trim() || null : null,
			durationMinutes:
				performed === 'yes' ? parseDuration(durationMinutes) : null,
			startProofUrl: performed === 'yes' ? startProofUrl : null,
			finishProofUrl: performed === 'yes' ? finishProofUrl : null,
		});
	}

	const debouncedQuickSave = debounce(() => {
		debouncedTextSave.cancel();
		void handleSave();
	}, 500);

	const debouncedTextSave = debounce(() => {
		debouncedQuickSave.cancel();
		void handleSave();
	}, 1500);

	function scheduleSave(delayMs = 500) {
		if (!journal.isEditable) return;
		if (delayMs >= 500) {
			debouncedQuickSave.cancel();
			debouncedTextSave();
		} else {
			debouncedTextSave.cancel();
			debouncedQuickSave();
		}
	}

	onDestroy(() => {
		debouncedQuickSave.cancel();
		debouncedTextSave.cancel();
	});

	$effect(() => {
		const currentDate = date;
		const entry = journal.studyEntry;
		const isDateChange = currentDate !== lastHydratedDate;
		if (!isDateChange) {
			const localSig = untrack(() => currentSignature());
			if (saving || localSig !== lastSavedSignature) return;
		}
		lastHydratedDate = currentDate;
		if (!entry) {
			performed = null;
			skipReason = '';
			topic = '';
			media = '';
			durationMinutes = '';
			startProofUrl = null;
			finishProofUrl = null;
			lastSavedSignature = untrack(() => currentSignature());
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
		lastSavedSignature = untrack(() => currentSignature());
	});

	async function handleSave() {
		if (!journal.isEditable) return;
		if (performed === null && !journal.studyEntry) return;
		const sig = currentSignature();
		if (sig === lastSavedSignature) return;
		const seq = ++saveSeq;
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
								performed === 'yes' ? parseDuration(durationMinutes) : null,
							startProofUrl: performed === 'yes' ? startProofUrl : null,
							finishProofUrl: performed === 'yes' ? finishProofUrl : null,
						});
			const updated = unwrapApi(response, (payload) =>
				gamification.enqueue(payload),
			).data as JournalDetail;
			if (seq !== saveSeq) return;
			lastSavedSignature = sig;
			onSaved(updated);
		} catch (err) {
			if (seq === saveSeq) {
				toast.error(
					err instanceof ApiError ? err.message : 'Gagal menyimpan belajar.',
				);
			}
		} finally {
			if (seq === saveSeq) saving = false;
		}
	}
</script>

<section class="py-8">
	<h2 class="mb-4 flex items-center gap-2.5">
		<IconNotebook class="size-6 shrink-0 text-amber-500" stroke={2} />
		<span
			class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
		>
			Gemar Belajar
		</span>
		<InfoHint
			label="Gemar Belajar"
			text="Catat topik, media belajar, durasi, serta bukti mulai dan selesai untuk mendapatkan poin belajar."
		/>
		{#if saving}
			<span
				class="text-muted-foreground ml-auto inline-flex items-center gap-1.5 text-xs font-medium"
			>
				<Spinner class="size-3.5" />
				Menyimpan...
			</span>
		{:else if performed !== null}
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
							scheduleSave(0);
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
							oninput={() => scheduleSave(500)}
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
								oninput={() => scheduleSave(500)}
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
								oninput={() => scheduleSave(500)}
							/>
						</Field.Field>
					</div>

					<div class="grid gap-4 sm:grid-cols-2">
						<ProofUploadField
							id="study-proof-start"
							label="Mana bukti kamu mulai belajar?"
							value={startProofUrl}
							disabled={!journal.isEditable}
							onChange={(key) => {
								startProofUrl = key;
								scheduleSave(0);
							}}
						/>
						<ProofUploadField
							id="study-proof-finish"
							label="Mana bukti kamu selesai belajar?"
							value={finishProofUrl}
							disabled={!journal.isEditable}
							onChange={(key) => {
								finishProofUrl = key;
								scheduleSave(0);
							}}
						/>
					</div>

					<Field.Field class="sm:max-w-52">
						<Field.FieldLabel for="study-duration">Durasi</Field.FieldLabel>
						<DurationInput
							id="study-duration"
							disabled={!journal.isEditable}
							bind:value={durationMinutes}
							oninput={() => scheduleSave(500)}
						/>
					</Field.Field>
				{/if}
			</Field.FieldGroup>
		{/if}
	</div>
</section>
