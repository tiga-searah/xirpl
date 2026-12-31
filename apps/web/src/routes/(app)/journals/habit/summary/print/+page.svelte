<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import Seo from '#lib/components/shared/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		formatIndonesianMonth,
		getMonthRange,
		INDONESIAN_MONTHS,
		isValidDateString,
		parseYearMonth,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import PrintOverviewSheet from '#lib/features/journals/print/PrintOverviewSheet.svelte';
	import PrintStudentsSheet from '#lib/features/journals/print/PrintStudentsSheet.svelte';
	import type {
		ClassJournalStudent,
		ClassJournalSummary,
	} from '#lib/features/journals/types.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const STUDENTS_PER_PAGE = 6;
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
	let loading = $state(true);
	let error = $state<string | null>(null);

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto(`/journals/habit/summary?from=${from}&to=${to}`);
		}
	}

	function formatPeriodLabel(rangeFrom: string, rangeTo: string) {
		const ym = parseYearMonth(rangeFrom);
		const bounds = getMonthRange(ym.year, ym.month);
		if (rangeFrom === bounds.from && rangeTo === bounds.to) {
			return formatIndonesianMonth(ym.year, ym.month);
		}
		const [fy, fm, fd] = rangeFrom.split('-').map(Number);
		const [ty, tm, td] = rangeTo.split('-').map(Number);
		const fromMonth = INDONESIAN_MONTHS[fm - 1]?.slice(0, 3) ?? '';
		const toMonth = INDONESIAN_MONTHS[tm - 1]?.slice(0, 3) ?? '';
		if (fy === ty) return `${fd} ${fromMonth} – ${td} ${toMonth} ${ty}`;
		return `${fd} ${fromMonth} ${fy} – ${td} ${toMonth} ${ty}`;
	}

	let periodLabel = $derived(
		data
			? formatPeriodLabel(
					toDateKey(data.from as Date | string),
					toDateKey(data.to as Date | string),
				)
			: formatPeriodLabel(from, to),
	);

	let studentPages = $derived.by(() => {
		if (!data) return [] as ClassJournalStudent[][];
		const chunks: ClassJournalStudent[][] = [];
		for (let i = 0; i < data.students.length; i += STUDENTS_PER_PAGE) {
			chunks.push(data.students.slice(i, i + STUDENTS_PER_PAGE));
		}
		return chunks;
	});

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

<Seo
	title={`Cetak Rekap Jurnal (${from} – ${to})`}
	description="Tampilan cetak rekap jurnal kebiasaan siswa XI RPL."
	noindex
/>

<div class="flex flex-col gap-6 print:block print:gap-0">
	<div
		class="mx-auto flex w-full max-w-[210mm] items-center justify-between gap-3 print:hidden"
	>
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
			Cetak PDF
		</Button>
	</div>

	{#if loading}
		<Skeleton class="mx-auto h-[297mm] w-full max-w-[210mm] rounded-2xl" />
	{:else if error || !data}
		<p class="text-danger-ink text-center text-sm">
			{error ?? 'Data laporan tidak tersedia.'}
		</p>
	{:else}
		<div class="flex flex-col items-center gap-8 print:block print:gap-0">
			<PrintOverviewSheet {data} {periodLabel} />
			{#each studentPages as pageStudents, pageIdx (pageIdx)}
				<PrintStudentsSheet
					students={pageStudents}
					pageNumber={pageIdx + 2}
					showHeading={pageIdx === 0}
				/>
			{/each}
		</div>
	{/if}
</div>
