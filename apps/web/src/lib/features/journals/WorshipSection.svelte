<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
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

	$effect(() => {
		const entries = journal.worshipEntries;
		tahajud =
			entries.find((item) => item.isCore && item.name === 'tahajud')
				?.completed ?? false;
		dhuha =
			entries.find((item) => item.isCore && item.name === 'dhuha')?.completed ??
			false;
		qobliyahSubuh =
			entries.find((item) => item.isCore && item.name === 'qobliyah_subuh')
				?.completed ?? false;
		badiyahIsya =
			entries.find((item) => item.isCore && item.name === 'badiyah_isya')
				?.completed ?? false;
		extras = entries
			.filter((item) => !item.isCore)
			.map((item) => ({
				id: item.id,
				name: item.name,
				completed: item.completed,
			}));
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
	}

	function addExtra() {
		const trimmed = newExtraName.trim();
		if (!trimmed || extras.length >= 20) return;
		extras = [
			...extras,
			{ id: `new-${crypto.randomUUID()}`, name: trimmed, completed: true },
		];
		newExtraName = '';
	}

	function removeExtra(id: string) {
		extras = extras.filter((item) => item.id !== id);
	}

	async function handleSave() {
		saving = true;
		try {
			const response = await api.journals({ date }).worship.put({
				core: { tahajud, dhuha, qobliyahSubuh, badiyahIsya },
				extras: extras.map((item) => ({
					name: item.name,
					completed: item.completed,
				})),
			});
			const updated = unwrapApi(response, (payload) =>
				gamification.enqueue(payload),
			).data as JournalDetail;
			onSaved(updated);
			toast.success('Catatan ibadah disimpan.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menyimpan ibadah.',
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
				class="bg-brand-soft text-brand-ink flex size-9 shrink-0 items-center justify-center rounded-xl"
			>
				<IconMoonStars class="size-5" stroke={2} />
			</div>
			<div>
				<Card.Title class="font-display text-lg font-bold">Ibadah</Card.Title>
				<Card.Description>
					Salat sunnah utama & amalan tambahan (+2 poin).
				</Card.Description>
			</div>
		</div>
		<Badge variant="secondary" class="shrink-0 tabular-nums">
			{journal.breakdown.worship} poin
		</Badge>
	</Card.Header>

	<Card.Content class="flex flex-col gap-5">
		<Field.FieldSet>
			<Field.FieldLegend variant="label">Ibadah utama</Field.FieldLegend>
			<div class="grid gap-2.5 sm:grid-cols-2">
				{#each CORE_WORSHIP_FIELDS as item (item.key)}
					<label
						for={`worship-${item.key}`}
						class={cn(
							'flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-3 transition-colors',
							getCoreValue(item.key)
								? 'border-brand/50 bg-brand-soft'
								: 'border-border bg-card hover:bg-muted/50',
							!journal.isEditable && 'pointer-events-none opacity-75',
						)}
					>
						<Checkbox
							id={`worship-${item.key}`}
							checked={getCoreValue(item.key)}
							disabled={!journal.isEditable}
							onCheckedChange={(checked) =>
								setCoreValue(item.key, checked === true)}
						/>
						<div class="flex min-w-0 flex-col">
							<span class="truncate text-sm font-semibold text-foreground">
								{item.label}
							</span>
							<span class="text-muted-foreground text-xs">{item.hint}</span>
						</div>
					</label>
				{/each}
			</div>
		</Field.FieldSet>

		<Separator />

		<div class="flex flex-col gap-3">
			<div class="flex items-center justify-between gap-2">
				<span class="text-sm font-semibold text-foreground">
					Amalan tambahan ({extras.length}/20)
				</span>
			</div>

			{#if extras.length > 0}
				<div class="flex flex-col gap-2">
					{#each extras as extra (extra.id)}
						<div
							class="border-border bg-card flex items-center gap-3 rounded-xl border-2 px-3 py-2"
						>
							<Checkbox
								checked={extra.completed}
								disabled={!journal.isEditable}
								onCheckedChange={(checked) => {
									extra.completed = checked === true;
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
						</div>
					{/each}
				</div>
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
	</Card.Content>

	{#if journal.isEditable}
		<Card.Footer class="justify-end">
			<Button disabled={saving} onclick={() => void handleSave()}>
				{#if saving}
					<Spinner data-icon="inline-start" />
					Menyimpan...
				{:else}
					<IconCheck data-icon="inline-start" stroke={2.5} />
					Simpan ibadah
				{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
