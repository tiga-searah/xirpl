<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibTime } from '#lib/utils/format.js';
	import ExerciseSection from './ExerciseSection.svelte';
	import { shiftDateString, toWibDateString } from './journal-dates.js';
	import StudySection from './StudySection.svelte';
	import type { JournalDetail } from './types.js';
	import WorshipSection from './WorshipSection.svelte';

	let {
		date,
		onSaved,
		onResetToday,
	}: {
		date: string;
		onSaved?: () => void;
		onResetToday?: () => void;
	} = $props();

	let journal = $state.raw<JournalDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	const todayWib = toWibDateString();
	const yesterdayWib = shiftDateString(todayWib, -1);

	let checkinTitle = $derived(
		journal?.checkin?.mode === 'early_wake' ? 'Bangun Pagi' : 'Kehadiran',
	);

	async function load(targetDate: string) {
		loading = true;
		error = null;
		try {
			const response =
				targetDate === toWibDateString()
					? await api.journals.today.get()
					: await api.journals({ date: targetDate }).get();
			journal = unwrapApi(response).data as JournalDetail;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Jurnal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function handleSaved(updated: JournalDetail) {
		journal = updated;
		onSaved?.();
	}

	$effect(() => {
		void load(date);
	});
</script>

<div class="flex flex-col">
	{#if !loading && journal && !journal.isEditable}
		<div
			role="status"
			class="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-300"
		>
			<IconLock class="size-5 shrink-0" stroke={2} />
			<span>Catatan tanggal ini terkunci</span>
			{#if onResetToday}
				<button
					type="button"
					onclick={onResetToday}
					class="ml-auto cursor-pointer font-semibold underline underline-offset-2"
				>
					Ke hari ini
				</button>
			{/if}
		</div>
	{:else if !loading && journal && date === yesterdayWib && journal.isEditable}
		<div
			role="status"
			class="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-800 dark:text-violet-200"
		>
			<IconClock
				class="size-5 shrink-0 text-violet-600 dark:text-violet-400"
				stroke={2}
			/>
			<span>
				Masa tenggang aktif: catatan kemarin masih bisa diisi sebelum pukul
				03:00 WIB
			</span>
			{#if onResetToday}
				<button
					type="button"
					onclick={onResetToday}
					class="ml-auto cursor-pointer font-semibold underline underline-offset-2"
				>
					Ke hari ini
				</button>
			{/if}
		</div>
	{/if}

	{#if loading}
		<div class="flex flex-col py-2">
			<Skeleton class="h-7 w-40 rounded-lg" />
			<div class="mt-6 flex flex-col gap-5">
				{#each [0, 1, 2, 3] as i (i)}
					<div
						class="flex flex-col gap-3 border-t border-border/70 pt-5 first:border-0 first:pt-0"
					>
						<Skeleton class="h-5 w-36 rounded-md" />
						<Skeleton class="h-12 w-full rounded-xl" />
					</div>
				{/each}
			</div>
		</div>
	{:else if error || !journal}
		<Empty.Root class="rounded-xl bg-muted/30 p-8">
			<Empty.Header>
				<Empty.Title>Jurnal gagal dimuat</Empty.Title>
				<Empty.Description>
					{error ?? 'Data jurnal tidak tersedia untuk tanggal ini.'}
				</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" onclick={() => void load(date)}>
					Coba lagi
				</Button>
			</Empty.Content>
		</Empty.Root>
	{:else}
		<section class="border-b border-border/70 pb-8">
			<h2 class="mb-4 flex items-center gap-2.5">
				<IconClock class="size-6 shrink-0 text-sky-500" stroke={2} />
				<span
					class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
				>
					{checkinTitle}
				</span>
				<InfoHint
					label={checkinTitle}
					text="Status kehadiran atau bangun pagi harianmu. Pencatatan dilakukan dari Beranda."
				/>
				{#if journal.checkin}
					<span
						class="bg-success-soft text-success-ink inline-flex size-5 shrink-0 items-center justify-center rounded-full"
					>
						<IconCheck class="size-3.5" stroke={3} />
						<span class="sr-only">Selesai</span>
					</span>
				{/if}
			</h2>

			<div class="flex flex-wrap items-center justify-between gap-3">
				{#if journal.checkin}
					<p class="text-sm">
						<span
							class={cn(
								'font-semibold',
								journal.checkin.isLate
									? 'text-amber-600 dark:text-amber-400'
									: 'text-emerald-600 dark:text-emerald-400',
							)}
						>
							{journal.checkin.isLate ? 'Terlambat' : 'Tepat waktu'}
						</span>
						<span class="text-muted-foreground">
							{' '}pada {formatWibTime(journal.checkin.checkedInAt)}
						</span>
					</p>
				{:else if date === todayWib && journal.isEditable}
					<p class="text-muted-foreground text-sm">Belum tercatat hari ini.</p>
					<Button variant="outline" href="/" class="shrink-0">
						Catat di Beranda
						<IconArrowRight data-icon="inline-end" stroke={2} />
					</Button>
				{:else}
					<p class="text-muted-foreground text-sm">
						Tidak ada catatan {checkinTitle.toLowerCase()} pada tanggal ini.
					</p>
				{/if}
			</div>
		</section>

		<WorshipSection {date} {journal} onSaved={handleSaved} />
		<ExerciseSection {date} {journal} onSaved={handleSaved} />
		<StudySection {date} {journal} onSaved={handleSaved} />
	{/if}
</div>
