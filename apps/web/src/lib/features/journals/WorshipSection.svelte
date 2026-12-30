<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { toastError } from '#lib/api/error-report.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { debounce } from '#lib/utils/debounce.js';
	import { CORE_WORSHIP_FIELDS } from './journal-dates.js';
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

	let tahajud = $state(false);
	let dhuha = $state(false);
	let qobliyahSubuh = $state(false);
	let badiyahIsya = $state(false);
	let extras = $state<Array<{ id: string; name: string; completed: boolean }>>(
		[],
	);
	let newExtraName = $state('');
	let saving = $state(false);
	let lastSavedSignature = '';
	let lastHydratedDate = '';
	let saveSeq = 0;

	function currentPayload() {
		return {
			core: { tahajud, dhuha, qobliyahSubuh, badiyahIsya },
			extras: extras
				.map((item) => ({
					name: item.name.trim(),
					completed: item.completed,
				}))
				.filter((item) => item.name.length > 0),
		};
	}

	function signatureOf(payload: ReturnType<typeof currentPayload>) {
		return JSON.stringify(payload);
	}

	const debouncedSave = debounce(() => {
		void handleSave();
	}, 500);

	function scheduleSave() {
		if (!journal.isEditable) return;
		debouncedSave();
	}

	onDestroy(() => {
		debouncedSave.cancel();
	});

	function findCoreCompleted(
		entries: JournalDetail['worshipEntries'],
		names: readonly string[],
	) {
		return (
			entries.find((item) => item.isCore && names.includes(item.name))
				?.completed ?? false
		);
	}

	$effect(() => {
		const currentDate = date;
		const entries = journal.worshipEntries;
		const isDateChange = currentDate !== lastHydratedDate;
		if (!isDateChange) {
			const localSig = untrack(() => signatureOf(currentPayload()));
			if (saving || localSig !== lastSavedSignature) return;
		}
		lastHydratedDate = currentDate;
		tahajud = findCoreCompleted(entries, ['Salat Tahajud', 'tahajud']);
		dhuha = findCoreCompleted(entries, ['Salat Dhuha', 'dhuha']);
		qobliyahSubuh = findCoreCompleted(entries, [
			'Salat Qobliyah Subuh',
			'qobliyah_subuh',
		]);
		badiyahIsya = findCoreCompleted(entries, [
			"Salat Ba'diah Isya",
			"Salat Ba'diyah Isya",
			'badiyah_isya',
		]);
		if (isDateChange) {
			extras = entries
				.filter((item) => !item.isCore)
				.map((item) => ({
					id: item.id,
					name: item.name,
					completed: item.completed,
				}));
		}
		lastSavedSignature = untrack(() => signatureOf(currentPayload()));
	});

	function getCoreValue(key: (typeof CORE_WORSHIP_FIELDS)[number]['key']) {
		if (key === 'tahajud') return tahajud;
		if (key === 'dhuha') return dhuha;
		if (key === 'qobliyahSubuh') return qobliyahSubuh;
		return badiyahIsya;
	}

	function setCoreValue(
		key: (typeof CORE_WORSHIP_FIELDS)[number]['key'],
		value: boolean,
	) {
		if (key === 'tahajud') tahajud = value;
		else if (key === 'dhuha') dhuha = value;
		else if (key === 'qobliyahSubuh') qobliyahSubuh = value;
		else badiyahIsya = value;
		scheduleSave();
	}

	let draftInputEl = $state<HTMLInputElement | null>(null);
	let pendingFocusId = $state<string | null>(null);

	function handleDraftInput(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const value = target.value;
		if (!value.trim() || extras.length >= 20) {
			newExtraName = value;
			return;
		}
		const id = `new-${crypto.randomUUID()}`;
		extras = [...extras, { id, name: value, completed: true }];
		newExtraName = '';
		target.value = '';
		pendingFocusId = id;
		scheduleSave();
	}

	function handleExtraNameInput(extraId: string, value: string) {
		const target = extras.find((item) => item.id === extraId);
		if (!target) return;
		target.name = value;
		scheduleSave();
	}

	function handleExtraBlur(extraId: string) {
		const target = extras.find((item) => item.id === extraId);
		if (!target) return;
		if (!target.name.trim()) {
			removeExtra(extraId);
			return;
		}
		target.name = target.name.trim();
	}

	function removeExtra(id: string) {
		extras = extras.filter((item) => item.id !== id);
		scheduleSave();
	}

	function focusIfPending(node: HTMLInputElement, id: string) {
		if (pendingFocusId === id) {
			pendingFocusId = null;
			node.focus();
			const len = node.value.length;
			node.setSelectionRange(len, len);
		}
	}

	async function handleSave() {
		if (!journal.isEditable) return;
		const payload = currentPayload();
		const sig = signatureOf(payload);
		if (sig === lastSavedSignature) return;
		const seq = ++saveSeq;
		saving = true;
		try {
			const response = await api.journals({ date }).worship.put(payload);
			const updated = unwrapApi(response, (gamif) =>
				gamification.enqueue(gamif),
			).data as JournalDetail;
			if (seq !== saveSeq) return;
			lastSavedSignature = sig;
			onSaved(updated);
		} catch (err) {
			if (seq === saveSeq) {
				toastError(err, 'Gagal menyimpan ibadah.');
			}
		} finally {
			if (seq === saveSeq) saving = false;
		}
	}
</script>

<section class="border-b border-border/70 py-8 first:pt-0">
	<h2 class="mb-4 flex items-center gap-2.5">
		<IconMoonStars class="size-6 shrink-0 text-violet-500" stroke={2} />
		<span
			class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
		>
			Ibadah
		</span>
		<InfoHint
			label="Ibadah"
			text="Centang tiap salat sunah yang kamu kerjakan hari ini. Salat Duha, Tahajud, Qobliyah Subuh, dan Ba'diah Isya serta amalan tambahan."
		/>
		{#if saving}
			<span
				class="text-muted-foreground ml-auto inline-flex items-center gap-1.5 text-xs font-medium"
			>
				<Spinner class="size-3.5" />
				Menyimpan...
			</span>
		{:else if tahajud || dhuha || qobliyahSubuh || badiyahIsya}
			<span
				class="bg-success-soft text-success-ink inline-flex size-5 shrink-0 items-center justify-center rounded-full"
			>
				<IconCheck class="size-3.5" stroke={3} />
				<span class="sr-only">Selesai</span>
			</span>
		{/if}
	</h2>

	<ul class="divide-y divide-border/70">
		{#each CORE_WORSHIP_FIELDS as item (item.key)}
			<li>
				<div
					class={cn(
						'flex items-center gap-3 py-3',
						!journal.isEditable && 'opacity-70',
					)}
				>
					<Checkbox
						id={`worship-${item.key}`}
						checked={getCoreValue(item.key)}
						disabled={!journal.isEditable}
						onCheckedChange={(checked) =>
							setCoreValue(item.key, checked === true)}
					/>
					<label
						for={`worship-${item.key}`}
						class={cn(
							'flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-foreground',
							journal.isEditable ? 'cursor-pointer' : 'cursor-not-allowed',
						)}
					>
						<span>{item.label}</span>
					</label>
					{#if getCoreValue(item.key)}
						<IconCheck
							class="text-success-ink ml-auto size-4 shrink-0"
							stroke={3}
						/>
					{/if}
				</div>
			</li>
		{/each}

		{#each extras as extra (extra.id)}
			<li>
				<div
					class={cn(
						'group flex items-center gap-3 py-3',
						!journal.isEditable && 'opacity-70',
					)}
				>
					<Checkbox
						checked={extra.completed}
						disabled={!journal.isEditable}
						onCheckedChange={(checked) => {
							extra.completed = checked === true;
							scheduleSave();
						}}
					/>
					{#if journal.isEditable}
						<input
							type="text"
							maxlength={100}
							value={extra.name}
							aria-label="Nama amalan tambahan"
							use:focusIfPending={extra.id}
							oninput={(event) =>
								handleExtraNameInput(
									extra.id,
									(event.currentTarget as HTMLInputElement).value,
								)}
							onblur={() => handleExtraBlur(extra.id)}
							onkeydown={(event: KeyboardEvent) => {
								if (event.key === 'Enter') {
									event.preventDefault();
									draftInputEl?.focus();
								} else if (event.key === 'Backspace' && !extra.name) {
									event.preventDefault();
									removeExtra(extra.id);
									draftInputEl?.focus();
								}
							}}
							class={cn(
								'min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-muted-foreground',
								extra.completed
									? 'text-foreground'
									: 'text-muted-foreground line-through',
							)}
						>
					{:else}
						<span
							class={cn(
								'min-w-0 flex-1 truncate text-sm font-medium',
								extra.completed
									? 'text-foreground'
									: 'text-muted-foreground line-through',
							)}
						>
							{extra.name}
						</span>
					{/if}
					{#if journal.isEditable}
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							class="text-muted-foreground hover:text-destructive shrink-0"
							aria-label={`Hapus ${extra.name || 'amalan'}`}
							onclick={() => removeExtra(extra.id)}
						>
							<IconTrash stroke={2} />
						</Button>
					{/if}
				</div>
			</li>
		{/each}

		{#if journal.isEditable && extras.length < 20}
			<li>
				<div class="flex items-center gap-3 py-3">
					<IconPlus
						class="text-muted-foreground size-4 shrink-0"
						stroke={2.25}
						aria-hidden="true"
					/>
					<input
						bind:this={draftInputEl}
						type="text"
						maxlength={100}
						placeholder="Tambah lainnya... (cth. Tadarus, Sedekah)"
						aria-label="Tambah amalan tambahan"
						value={newExtraName}
						oninput={handleDraftInput}
						class="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
					>
				</div>
			</li>
		{/if}
	</ul>
</section>
