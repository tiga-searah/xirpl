<script lang="ts">
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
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

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let journal = $state.raw<JournalDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let actionError = $state<string | null>(null);
	let checkingIn = $state(false);

	const todayWib = toWibDateString();
	const yesterdayWib = shiftDateString(todayWib, -1);

	let checkinTitle = $derived(
		journal?.checkin?.mode === 'early_wake' ? 'Bangun Pagi' : 'Kehadiran',
	);

	async function load(targetDate: string) {
		loading = true;
		error = null;
		actionError = null;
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

	async function handleCheckin() {
		checkingIn = true;
		actionError = null;
		try {
			const response = await api.checkins.post();
			unwrapApi(response, (payload) => gamification.enqueue(payload));
			toast.success('Kehadiran hari ini berhasil dicatat');
			await Promise.all([load(date), auth.load({ force: true })]);
			onSaved?.();
		} catch (err) {
			const message =
				err instanceof ApiError
					? err.message
					: 'Gagal mencatat kehadiran. Coba lagi.';
			actionError = message;
			toast.error(message);
		} finally {
			checkingIn = false;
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
	{#if actionError}
		<p
			role="alert"
			class="mb-6 flex items-start gap-2 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300"
		>
			<IconAlertTriangle class="mt-0.5 size-5 shrink-0" stroke={2} />
			<span>{actionError}</span>
		</p>
	{/if}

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
						class="flex flex-col gap-3 border-t border-dashed border-border/70 pt-5 first:border-0 first:pt-0"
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
		<WorshipSection {date} {journal} onSaved={handleSaved} />

		<section
			class="border-t border-dashed border-border/70 py-8 dark:border-border"
		>
			<h2 class="mb-5 flex items-center gap-2.5">
				<IconClock class="size-6 shrink-0 text-sky-500" stroke={2} />
				<span class="text-xl font-semibold text-foreground">
					{checkinTitle}
				</span>
				<InfoHint
					label={checkinTitle}
					text="Catat kehadiran atau bangun pagi tepat waktu untuk mendapatkan poin penuh dan menjaga streak harianmu."
				/>
				{#if journal.checkin}
					<span
						class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
					>
						<IconCheck class="size-3.5" stroke={3} />
						<span class="sr-only">Selesai</span>
					</span>
				{/if}
			</h2>

			{#if journal.checkin}
				<p class="mb-4 text-sm">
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
						{' '}pada {formatWibTime(journal.checkin.checkedInAt)} lewat
						{journal.checkin.method === 'rfid' ? 'RFID' : 'aplikasi'}
					</span>
				</p>
			{/if}

			<Button
				size="lg"
				class="h-10 w-full rounded-xl font-semibold sm:w-auto sm:min-w-48"
				disabled={Boolean(journal.checkin) ||
					!journal.isEditable ||
					date !== todayWib ||
					checkingIn}
				onclick={() => void handleCheckin()}
			>
				{#if journal.checkin}
					<IconCheck data-icon="inline-start" stroke={2.5} />
					{journal.checkin.mode === 'early_wake'
						? 'Sudah Bangun'
						: 'Sudah Absen'}
				{:else if checkingIn}
					<Spinner data-icon="inline-start" />
					Menyimpan...
				{:else if !journal.isEditable}
					Tidak tercatat
				{:else if date !== todayWib}
					Hanya untuk hari ini
				{:else}
					{checkinTitle === 'Bangun Pagi' ? 'Bangun Sekarang' : 'Hadir'}
				{/if}
			</Button>

			{#if !journal.checkin && date !== todayWib}
				<p class="text-muted-foreground mt-2 text-xs">
					{checkinTitle} hanya bisa dicatat pada hari itu sendiri.
				</p>
			{:else if !journal.checkin && date === todayWib && journal.isEditable}
				<p class="text-muted-foreground mt-2 text-xs">
					Catat kehadiran tepat waktu supaya tidak tercatat kesiangan dan
					menjaga streak.
				</p>
			{:else if !journal.checkin && !journal.isEditable}
				<p class="text-muted-foreground mt-2 text-xs">
					Tidak ada catatan {checkinTitle.toLowerCase()} pada tanggal ini.
				</p>
			{/if}
		</section>

		<ExerciseSection {date} {journal} onSaved={handleSaved} />
		<StudySection {date} {journal} onSaved={handleSaved} />
	{/if}
</div>
