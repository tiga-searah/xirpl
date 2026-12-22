<script lang="ts">
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import JournalClassSummary from '#lib/features/journals/JournalClassSummary.svelte';
	import {
		getMonthRange,
		getSummaryExportUrl,
		isValidDateString,
		parseYearMonth,
		shiftDateString,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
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
	let exportUrl = $derived(getSummaryExportUrl(from, to));
	let printUrl = $derived(
		`/journals/summary/print?${new URLSearchParams({ from, to }).toString()}`,
	);

	async function updateRange(nextFrom: string, nextTo: string) {
		const params = new URLSearchParams({ from: nextFrom, to: nextTo });
		await goto(`/journals/summary?${params.toString()}`, {
			replaceState: true,
		});
	}
</script>

<svelte:head>
	<title>Rekap Jurnal · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Rekap Kelas"
		title="Ringkasan Jurnal"
		desc="Pantau capaian harian kelas, distribusi skor, dan unduh laporan Excel atau cetak PDF."
	>
		<div class="flex flex-wrap gap-2">
			<Button variant="secondary" href={exportUrl}>
				<IconDownload data-icon="inline-start" stroke={2} />
				Unduh XLSX
			</Button>
			<Button variant="outline" href={printUrl}>
				<IconPrinter data-icon="inline-start" stroke={2} />
				Cetak PDF
			</Button>
		</div>
	</PageHero>

	<div class="flex flex-wrap items-end gap-3">
		<Field.Field class="w-auto">
			<Field.FieldLabel for="summary-from">Dari tanggal</Field.FieldLabel>
			<Input
				id="summary-from"
				type="date"
				value={from}
				onchange={(event: Event) => {
					const val = (event.currentTarget as HTMLInputElement).value;
					if (isValidDateString(val)) void updateRange(val, to);
				}}
			/>
		</Field.Field>

		<Field.Field class="w-auto">
			<Field.FieldLabel for="summary-to">Sampai tanggal</Field.FieldLabel>
			<Input
				id="summary-to"
				type="date"
				value={to}
				onchange={(event: Event) => {
					const val = (event.currentTarget as HTMLInputElement).value;
					if (isValidDateString(val)) void updateRange(from, val);
				}}
			/>
		</Field.Field>

		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={() =>
					void updateRange(shiftDateString(todayWib, -6), todayWib)}
			>
				7 hari
			</Button>
			<Button
				variant="outline"
				size="sm"
				onclick={() =>
					void updateRange(shiftDateString(todayWib, -29), todayWib)}
			>
				30 hari
			</Button>
			<Button
				variant="outline"
				size="sm"
				onclick={() => void updateRange(defaultFrom, todayWib)}
			>
				Bulan ini
			</Button>
		</div>
	</div>

	<JournalClassSummary {from} {to} />
</div>
