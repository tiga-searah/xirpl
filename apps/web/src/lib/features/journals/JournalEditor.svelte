<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { formatWibTime } from '#lib/utils/format.js';
	import ExerciseSection from './ExerciseSection.svelte';
	import {
		formatJournalDateHeading,
		shiftDateString,
		toWibDateString,
	} from './journal-dates.js';
	import StudySection from './StudySection.svelte';
	import type { JournalDetail } from './types.js';
	import WorshipSection from './WorshipSection.svelte';

	let {
		date,
		onSaved,
	}: {
		date: string;
		onSaved?: () => void;
	} = $props();

	let journal = $state.raw<JournalDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	const todayWib = toWibDateString();
	const yesterdayWib = shiftDateString(todayWib, -1);

	let dateHeading = $derived(formatJournalDateHeading(date));
	let breakdownItems = $derived(
		journal
			? [
					{ label: 'Absen', value: journal.breakdown.checkin },
					{ label: 'Ibadah', value: journal.breakdown.worship },
					{ label: 'Olahraga', value: journal.breakdown.exercise },
					{ label: 'Belajar', value: journal.breakdown.study },
				]
			: [],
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

<div class="flex flex-col gap-5">
	<Card.Root>
		<Card.Header class="gap-3">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-col gap-1">
					<div class="flex flex-wrap items-center gap-2">
						<Card.Title class="font-display text-xl font-bold">
							{dateHeading}
						</Card.Title>
						{#if date === todayWib}
							<Badge variant="default">Hari ini</Badge>
						{:else if date === yesterdayWib && journal?.isEditable}
							<Badge variant="warning">
								<IconClock stroke={2.25} />
								Batas 03:00 WIB
							</Badge>
						{:else if journal && !journal.isEditable}
							<Badge variant="outline">
								<IconLock stroke={2} />
								Hanya baca
							</Badge>
						{/if}
					</div>
					<Card.Description>
						{#if loading}
							Memuat ringkasan poin...
						{:else if journal?.isEditable}
							Setiap modul langsung menyimpan & memperbarui poinmu.
						{:else}
							Catatan tanggal ini sudah terkunci pada pukul 03:00 WIB.
						{/if}
					</Card.Description>
				</div>

				{#if loading}
					<Skeleton class="h-10 w-28 rounded-full" />
				{:else if journal}
					<div class="text-right">
						<span
							class="font-display text-3xl font-bold text-foreground tabular-nums"
						>
							{journal.totalPoints}
						</span>
						<span class="text-muted-foreground text-sm font-semibold">
							/ 100 poin
						</span>
					</div>
				{/if}
			</div>

			{#if loading}
				<Skeleton class="h-3 w-full rounded-full" />
				<div class="flex flex-wrap gap-2">
					{#each [0, 1, 2, 3] as i (i)}
						<Skeleton class="h-7 w-24 rounded-full" />
					{/each}
				</div>
			{:else if journal}
				<Progress value={Math.min(100, journal.totalPoints)} max={100} />
				<div class="flex flex-wrap items-center gap-2">
					{#each breakdownItems as item (item.label)}
						<Badge variant="outline" class="tabular-nums">
							{item.label}: {item.value}
						</Badge>
					{/each}
				</div>
			{/if}
		</Card.Header>
	</Card.Root>

	{#if loading}
		{#each [0, 1, 2] as i (i)}
			<Skeleton class="h-56 w-full rounded-2xl" />
		{/each}
	{:else if error || !journal}
		<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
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
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<div
						class="bg-brand-soft text-brand-ink flex size-9 shrink-0 items-center justify-center rounded-xl"
					>
						<IconCheck class="size-5" stroke={2.5} />
					</div>
					<div>
						<Card.Title class="font-display text-lg font-bold">
							Kehadiran
						</Card.Title>
						<Card.Description>
							{#if journal.checkin}
								Dicatat pukul {formatWibTime(journal.checkin.checkedInAt)} lewat
								{journal.checkin.method === 'rfid' ? 'RFID' : 'aplikasi'}
								{journal.checkin.isLate ? '(terlambat)' : '(tepat waktu)'}.
							{:else if date === todayWib}
								Belum absen hari ini. Absen dari Beranda untuk mencatat poin.
							{:else}
								Tidak ada catatan absen pada tanggal ini.
							{/if}
						</Card.Description>
					</div>
				</div>

				<div class="flex items-center gap-2">
					<Badge variant={journal.checkin ? 'success' : 'secondary'}>
						{journal.breakdown.checkin} poin
					</Badge>
					{#if !journal.checkin && date === todayWib}
						<Button variant="outline" size="sm" href="/">Absen</Button>
					{/if}
				</div>
			</Card.Header>
		</Card.Root>

		<WorshipSection {date} {journal} onSaved={handleSaved} />
		<ExerciseSection {date} {journal} onSaved={handleSaved} />
		<StudySection {date} {journal} onSaved={handleSaved} />
	{/if}
</div>
