<script lang="ts">
	import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { debounce } from '#lib/utils/debounce.js';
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
	let durationMinutes = $state<string | number | null>('');
	let proofUrl = $state<string | null>(null);
	let saving = $state(false);
	let lastSavedSignature = '';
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
			exerciseType: performed === 'yes' ? exerciseType.trim() || null : null,
			intensity: performed === 'yes' ? intensity : null,
			durationMinutes:
				performed === 'yes' ? parseDuration(durationMinutes) : null,
			proofUrl: performed === 'yes' ? proofUrl : null,
		});
	}

	const debouncedQuickSave = debounce(() => {
		debouncedTextSave.cancel();
		void handleSave();
	}, 500);

	const debouncedTextSave = debounce(() => {
		debouncedQuickSave.cancel();
		void handleSave();
	}, 800);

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
		const entry = journal.exerciseEntry;
		if (!entry) {
			performed = null;
			skipReason = '';
			exerciseType = '';
			intensity = 'medium';
			durationMinutes = '';
			proofUrl = null;
			lastSavedSignature = untrack(() => currentSignature());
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
		lastSavedSignature = untrack(() => currentSignature());
	});

	async function handleSave() {
		if (!journal.isEditable) return;
		if (performed === null && !journal.exerciseEntry) return;
		const sig = currentSignature();
		if (sig === lastSavedSignature) return;
		const seq = ++saveSeq;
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
								performed === 'yes' ? parseDuration(durationMinutes) : null,
							proofUrl: performed === 'yes' ? proofUrl : null,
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
					err instanceof ApiError ? err.message : 'Gagal menyimpan olahraga.',
				);
			}
		} finally {
			if (seq === saveSeq) saving = false;
		}
	}
</script>

<section class="border-b border-border/70 py-8">
	<h2 class="mb-4 flex items-center gap-2.5">
		<IconBarbell class="size-6 shrink-0 text-emerald-500" stroke={2} />
		<span
			class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
		>
			Olahraga
		</span>
		<InfoHint
			label="Olahraga"
			text="Catat aktivitas fisik, intensitas, durasi, dan foto bukti untuk mendapatkan poin olahraga."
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
				Apakah kamu berolahraga hari ini?
			</p>
			<fieldset
				aria-label="Apakah kamu berolahraga hari ini?"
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
						<Field.FieldLabel for="exercise-skip-reason">
							Alasan tidak berolahraga
						</Field.FieldLabel>
						<Textarea
							id="exercise-skip-reason"
							placeholder="Contoh: Sedang kurang sehat atau cuaca hujan."
							rows={3}
							disabled={!journal.isEditable}
							bind:value={skipReason}
							oninput={() => scheduleSave(500)}
						/>
					</Field.Field>
				{:else}
					<div class="grid gap-4 sm:grid-cols-2">
						<Field.Field>
							<Field.FieldLabel for="exercise-type">
								Olahraga apa yang kamu lakukan?
							</Field.FieldLabel>
							<Input
								id="exercise-type"
								placeholder="Contoh: Lari / Jogging"
								disabled={!journal.isEditable}
								bind:value={exerciseType}
								oninput={() => scheduleSave(500)}
							/>
							{#if journal.isEditable}
								<div class="flex flex-wrap gap-1.5 pt-1">
									{#each SPORT_SUGGESTIONS as sport (sport)}
										<Button
											type="button"
											variant="outline"
											size="xs"
											onclick={() => {
												exerciseType = sport;
												scheduleSave(0);
											}}
										>
											{sport}
										</Button>
									{/each}
								</div>
							{/if}
						</Field.Field>

						<Field.Field>
							<Field.FieldLabel for="exercise-duration">
								Berapa menit kamu berolahraga?
							</Field.FieldLabel>
							<Input
								id="exercise-duration"
								type="number"
								min="1"
								max="1440"
								placeholder="30"
								disabled={!journal.isEditable}
								bind:value={durationMinutes}
								oninput={() => scheduleSave(500)}
							/>
						</Field.Field>
					</div>

					<Field.Field>
						<Field.FieldLabel>Intensitas</Field.FieldLabel>
						<Tabs.Root
							value={intensity}
							onValueChange={(value) => {
								if (
									value === 'light' ||
									value === 'medium' ||
									value === 'heavy'
								) {
									intensity = value;
									scheduleSave(0);
								}
							}}
							class="w-full"
						>
							<Tabs.List class="w-full">
								<Tabs.Trigger
									value="light"
									disabled={!journal.isEditable}
									class="flex-1"
								>
									Ringan
								</Tabs.Trigger>
								<Tabs.Trigger
									value="medium"
									disabled={!journal.isEditable}
									class="flex-1"
								>
									Sedang
								</Tabs.Trigger>
								<Tabs.Trigger
									value="heavy"
									disabled={!journal.isEditable}
									class="flex-1"
								>
									Berat
								</Tabs.Trigger>
							</Tabs.List>
						</Tabs.Root>
					</Field.Field>

					<ProofUploadField
						id="exercise-proof"
						label="Mana bukti olahragamu?"
						value={proofUrl}
						disabled={!journal.isEditable}
						onChange={(key) => {
							proofUrl = key;
							scheduleSave(0);
						}}
					/>
				{/if}
			</Field.FieldGroup>
		{/if}
	</div>
</section>
