<script lang="ts">
	import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import JournalClassSummary from '#lib/features/journals/JournalClassSummary.svelte';
	import {
		formatIndonesianMonth,
		getMonthRange,
		getSummaryExportUrl,
		INDONESIAN_MONTHS,
		isValidDateString,
		parseYearMonth,
		shiftDateString,
		shiftMonth,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import type { ClassJournalStudent } from '#lib/features/journals/types.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const todayWib = toWibDateString();
	const currentMonth = parseYearMonth(todayWib);
	const defaultFrom = getMonthRange(currentMonth.year, currentMonth.month).from;
	const last7From = shiftDateString(todayWib, -6);
	const last30From = shiftDateString(todayWib, -29);

	let summaryMeta = $state<{ studentCount: number; daysCount: number } | null>(
		null,
	);
	let pushedMember = $state(false);

	let from = $derived.by(() => {
		const raw = page.url.searchParams.get('from');
		return isValidDateString(raw) ? raw : defaultFrom;
	});
	let to = $derived.by(() => {
		const raw = page.url.searchParams.get('to');
		return isValidDateString(raw) ? raw : todayWib;
	});
	let selectedMember = $derived(page.url.searchParams.get('member'));

	let activeMonth = $derived(parseYearMonth(from));
	let currentMonthLabel = $derived(
		INDONESIAN_MONTHS[activeMonth.month - 1] ?? '',
	);
	let periodLabel = $derived.by(() => {
		const monthBounds = getMonthRange(activeMonth.year, activeMonth.month);
		if (from === monthBounds.from && to === monthBounds.to) {
			return formatIndonesianMonth(activeMonth.year, activeMonth.month);
		}
		const [fy, fm, fd] = from.split('-').map(Number);
		const [ty, tm, td] = to.split('-').map(Number);
		const fromMonth = INDONESIAN_MONTHS[fm - 1]?.slice(0, 3) ?? '';
		const toMonth = INDONESIAN_MONTHS[tm - 1]?.slice(0, 3) ?? '';
		if (fy === ty) {
			return `${fd} ${fromMonth} – ${td} ${toMonth} ${ty}`;
		}
		return `${fd} ${fromMonth} ${fy} – ${td} ${toMonth} ${ty}`;
	});
	let metaLine = $derived(
		summaryMeta
			? `${summaryMeta.studentCount} anggota · ${periodLabel} (${summaryMeta.daysCount} hari)`
			: periodLabel,
	);

	let exportUrl = $derived(getSummaryExportUrl(from, to));
	let printUrl = $derived(
		`/journals/habit/summary/print?${new URLSearchParams({ from, to }).toString()}`,
	);
	let activePreset = $derived(
		to !== todayWib
			? null
			: from === last7From
				? '7d'
				: from === last30From
					? '30d'
					: from === defaultFrom
						? 'month'
						: null,
	);

	function buildUrl(
		nextFrom: string,
		nextTo: string,
		nextMember: string | null = selectedMember,
	) {
		const params = new URLSearchParams({ from: nextFrom, to: nextTo });
		if (nextMember) params.set('member', nextMember);
		return `/journals/habit/summary?${params.toString()}`;
	}

	async function updateRange(nextFrom: string, nextTo: string) {
		await goto(buildUrl(nextFrom, nextTo), { replaceState: true });
	}

	async function stepActiveMonth(delta: number) {
		const shifted = shiftMonth(activeMonth.year, activeMonth.month, delta);
		const range = getMonthRange(shifted.year, shifted.month);
		await updateRange(range.from, range.to);
	}

	async function selectMonth(monthIndex: number) {
		const range = getMonthRange(activeMonth.year, monthIndex + 1);
		await updateRange(range.from, range.to);
	}

	async function handleSelectMember(student: ClassJournalStudent) {
		pushedMember = true;
		await goto(buildUrl(from, to, student.user.username), {
			replaceState: false,
		});
	}

	async function handleBackMember() {
		if (pushedMember && typeof window !== 'undefined') {
			pushedMember = false;
			window.history.back();
			return;
		}
		await goto(buildUrl(from, to, null), { replaceState: true });
	}
</script>

<svelte:head>
	<title>Rekap Jurnal | XI RPL</title>
</svelte:head>

<div class="w-full">
	<PageHero
		pill="Summary"
		title="Rekap Jurnal"
		desc="Ringkasan aktivitas jurnal dan perkembangan seluruh anggota kelas."
	>
		{#if !selectedMember}
			<div class="flex flex-wrap items-center gap-2">
				<Button variant="secondary" href={exportUrl} class="h-10 rounded-xl">
					<IconDownload class="size-4" stroke={2} />
					Unduh XLSX
				</Button>
				<Button variant="outline" href={printUrl} class="h-10 rounded-xl">
					<IconPrinter class="size-4" stroke={2} />
					Cetak PDF
				</Button>
			</div>
		{/if}
	</PageHero>

	<div
		class="mt-5 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-5"
	>
		<p
			class="w-full text-center text-sm font-medium text-muted-foreground tabular-nums sm:w-auto sm:text-left"
		>
			{metaLine}
		</p>

		<div
			class="flex w-full flex-wrap items-center justify-center gap-2.5 sm:w-auto sm:justify-start"
		>
			<div
				class="flex h-10 items-center gap-0.5 rounded-xl border-2 border-border bg-card p-1"
			>
				<button
					type="button"
					aria-label="Bulan sebelumnya"
					onclick={() => void stepActiveMonth(-1)}
					class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
				>
					<IconChevronLeft class="size-4" stroke={2} />
				</button>

				<Select.Root
					type="single"
					value={String(activeMonth.month - 1)}
					onValueChange={(val) => {
						const idx = Number(val);
						if (!Number.isNaN(idx)) void selectMonth(idx);
					}}
				>
					<Select.Trigger
						size="sm"
						aria-label="Pilih bulan"
						class="h-8 cursor-pointer gap-1.5 rounded-lg border-0 bg-transparent px-2.5 text-sm font-medium text-foreground shadow-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
					>
						<IconCalendar class="size-4 text-muted-foreground" stroke={2} />
						<span>{currentMonthLabel}</span>
					</Select.Trigger>
					<Select.Content align="end" class="w-44 rounded-xl">
						<Select.Group>
							<Select.Label class="text-xs text-muted-foreground">
								Pilih Bulan ({activeMonth.year})
							</Select.Label>
							<Select.Separator />
							{#each INDONESIAN_MONTHS as name, idx (name)}
								<Select.Item
									value={String(idx)}
									label={name}
									class="cursor-pointer rounded-lg font-medium"
								>
									{name}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>

				<button
					type="button"
					aria-label="Bulan berikutnya"
					onclick={() => void stepActiveMonth(1)}
					class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
				>
					<IconChevronRight class="size-4" stroke={2} />
				</button>
			</div>

			<div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
				<Field.Field class="min-w-0 flex-1 sm:w-36 sm:flex-none">
					<DatePicker
						id="summary-from"
						value={from}
						onValueChange={(val) => {
							if (isValidDateString(val)) void updateRange(val, to);
						}}
					/>
				</Field.Field>
				<span class="text-xs font-medium text-muted-foreground">–</span>
				<Field.Field class="min-w-0 flex-1 sm:w-36 sm:flex-none">
					<DatePicker
						id="summary-to"
						value={to}
						onValueChange={(val) => {
							if (isValidDateString(val)) void updateRange(from, val);
						}}
					/>
				</Field.Field>
			</div>

			<div
				class="flex w-full flex-wrap items-center justify-center gap-1.5 sm:w-auto sm:justify-start"
			>
				<Button
					variant={activePreset === '7d' ? 'secondary' : 'outline'}
					size="sm"
					class="rounded-xl"
					onclick={() => void updateRange(last7From, todayWib)}
				>
					7 hari
				</Button>
				<Button
					variant={activePreset === '30d' ? 'secondary' : 'outline'}
					size="sm"
					class="rounded-xl"
					onclick={() => void updateRange(last30From, todayWib)}
				>
					30 hari
				</Button>
				<Button
					variant={activePreset === 'month' ? 'secondary' : 'outline'}
					size="sm"
					class="rounded-xl"
					onclick={() => void updateRange(defaultFrom, todayWib)}
				>
					Bulan ini
				</Button>
			</div>
		</div>
	</div>

	<JournalClassSummary
		{from}
		{to}
		{selectedMember}
		onMeta={(meta) => (summaryMeta = meta)}
		onSelectMember={(student) => void handleSelectMember(student)}
		onBackMember={() => void handleBackMember()}
	/>
</div>
