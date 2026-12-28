<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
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
			extras: extras.map((item) => ({
				name: item.name,
				completed: item.completed,
			})),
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
		extras = entries
			.filter((item) => !item.isCore)
			.map((item) => ({
				id: item.id,
				name: item.name,
				completed: item.completed,
			}));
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

	function addExtra() {
		const trimmed = newExtraName.trim();
		if (!trimmed || extras.length >= 20) return;
		extras = [
			...extras,
			{ id: `new-${crypto.randomUUID()}`, name: trimmed, completed: true },
		];
		newExtraName = '';
		scheduleSave();
	}

	function removeExtra(id: string) {
		extras = extras.filter((item) => item.id !== id);
		scheduleSave();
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
				toast.error(
					err instanceof ApiError ? err.message : 'Gagal menyimpan ibadah.',
				);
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
	</ul>

	<div class="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4">
		<div class="flex items-center justify-between gap-2">
			<span class="text-sm font-medium text-foreground">
				Amalan tambahan ({extras.length}/20)
			</span>
		</div>

		{#if extras.length > 0}
			<ul class="divide-y divide-border/70">
				{#each extras as extra (extra.id)}
					<li class="flex items-center gap-3 py-2.5">
						<Checkbox
							checked={extra.completed}
							disabled={!journal.isEditable}
							onCheckedChange={(checked) => {
								extra.completed = checked === true;
								scheduleSave();
							}}
						/>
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
						{#if journal.isEditable}
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label={`Hapus ${extra.name}`}
								onclick={() => removeExtra(extra.id)}
							>
								<IconTrash stroke={2} />
							</Button>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if journal.isEditable && extras.length < 20}
			<div class="flex gap-2">
				<Input
					placeholder="Contoh: Tadarus Al-Qur'an, Sedekah"
					bind:value={newExtraName}
					onkeydown={(event: KeyboardEvent) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							addExtra();
						}
					}}
				/>
				<Button
					type="button"
					variant="outline"
					disabled={!newExtraName.trim()}
					onclick={addExtra}
				>
					<IconPlus data-icon="inline-start" stroke={2.25} />
					Tambah
				</Button>
			</div>
		{/if}
	</div>
</section>
