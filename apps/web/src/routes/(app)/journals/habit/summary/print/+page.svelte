<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		getMonthRange,
		isValidDateString,
		parseYearMonth,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import type { ClassJournalSummary } from '#lib/features/journals/types.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const todayWib = toWibDateString();
	const currentMonth = parseYearMonth(todayWib);
	const defaultFrom = getMonthRange(currentMonth.year, currentMonth.month).from;

	let from = $derived.by(() => {
		const raw = page.url.searchParams.get('from');
		return isValidDateString(raw) ? raw : defaultFrom;
	});
	let to = $derived.by(() => {
		const raw = page.url.searchParams.get('to');
		return isValidDateString(raw) ? raw : todayWib;
	});

	let data = $state.raw<ClassJournalSummary | null>(null);

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto(`/journals/habit/summary?from=${from}&to=${to}`);
		}
	}
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load(rangeFrom: string, rangeTo: string) {
		loading = true;
		error = null;
		try {
			const response = await api.journals.summary.get({
				query: { from: rangeFrom, to: rangeTo },
			});
			data = unwrapApi(response).data as ClassJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Laporan jurnal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(from, to);
	});
</script>

<svelte:head>
	<title>Cetak Rekap Jurnal ({from} – {to}) | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
		<Button
			variant="ghost"
			size="icon"
			onclick={handleBack}
			aria-label="Kembali"
			title="Kembali"
			class="group/back size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-6"
		>
			<IconArrowLeft
				stroke={2.25}
				class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
			/>
		</Button>
		<Button disabled={loading || !data} onclick={() => window.print()}>
			<IconPrinter data-icon="inline-start" stroke={2} />
			Cetak
		</Button>
	</div>

	{#if loading}
		<Skeleton class="h-96 w-full rounded-2xl" />
	{:else if error || !data}
		<p class="text-danger-ink text-sm">
			{error ?? 'Data laporan tidak tersedia.'}
		</p>
	{:else}
		<article
			class="border-border bg-card rounded-2xl border-2 p-4 sm:p-6 print:border-0 print:p-0"
		>
			<header class="border-border mb-5 border-b-2 pb-4">
				<h1 class="font-display text-2xl font-bold text-foreground">
					Rekap Jurnal Kebiasaan — Kelas XI RPL
				</h1>
				<p class="text-muted-foreground text-sm">
					SMK N 1 Kandeman · Periode {data.from} s.d.
					{data.to} ({data.daysCount}
					hari) · {data.studentCount} siswa
				</p>
			</header>

			<div
				class="mb-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 print:grid-cols-4"
			>
				<div class="border-border rounded-xl border p-3">
					<p class="text-muted-foreground text-xs">Rata-rata kelas</p>
					<p class="font-display text-xl font-bold tabular-nums">
						{data.summary.averageScore}
					</p>
				</div>
				<div class="border-border rounded-xl border p-3">
					<p class="text-muted-foreground text-xs">Hari tuntas</p>
					<p class="font-display text-xl font-bold tabular-nums">
						{data.summary.completedDays}
					</p>
				</div>
				<div class="border-border rounded-xl border p-3">
					<p class="text-muted-foreground text-xs">Terlambat</p>
					<p class="font-display text-xl font-bold tabular-nums">
						{data.summary.lateCount}
					</p>
				</div>
				<div class="border-border rounded-xl border p-3">
					<p class="text-muted-foreground text-xs">Perlu perhatian</p>
					<p class="font-display text-xl font-bold tabular-nums">
						{data.summary.needAttentionCount}
					</p>
				</div>
			</div>

			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left text-xs">
					<thead>
						<tr class="border-border border-b-2">
							<th class="py-2 pr-2 font-bold">No</th>
							<th class="py-2 pr-2 font-bold">Nama</th>
							<th class="py-2 px-2 text-right font-bold">Rata-rata</th>
							<th class="py-2 px-2 text-right font-bold">Absen</th>
							<th class="py-2 px-2 text-right font-bold">Ibadah</th>
							<th class="py-2 px-2 text-right font-bold">Olahraga</th>
							<th class="py-2 px-2 text-right font-bold">Belajar</th>
							<th class="py-2 px-2 text-right font-bold">Sempurna</th>
							<th class="py-2 pl-2 text-right font-bold">Terlambat</th>
						</tr>
					</thead>
					<tbody>
						{#each data.students as row, index (row.user.id)}
							<tr class="border-border border-b">
								<td class="py-2 pr-2 tabular-nums">{index + 1}</td>
								<td class="py-2 pr-2 font-medium">{row.user.displayName}</td>
								<td class="py-2 px-2 text-right font-bold tabular-nums">
									{row.averageScore}
								</td>
								<td class="py-2 px-2 text-right tabular-nums">
									{row.averageModules.checkin}
								</td>
								<td class="py-2 px-2 text-right tabular-nums">
									{row.averageModules.worship}
								</td>
								<td class="py-2 px-2 text-right tabular-nums">
									{row.averageModules.exercise}
								</td>
								<td class="py-2 px-2 text-right tabular-nums">
									{row.averageModules.study}
								</td>
								<td class="py-2 px-2 text-right tabular-nums">
									{row.perfectDays}
								</td>
								<td class="py-2 pl-2 text-right tabular-nums">
									{row.lateCount}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</article>
	{/if}
</div>
