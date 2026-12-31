<script lang="ts">
	import { type DateValue, parseDate } from '@internationalized/date';
	import IconDownload from '@tabler/icons-svelte-runes/icons/download';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import type { DateRange } from 'bits-ui';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { RangeCalendar } from '#lib/components/ui/range-calendar/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import JournalClassSummary from '#lib/features/journals/JournalClassSummary.svelte';
	import {
		getMonthRange,
		getSummaryExportUrl,
		isValidDateString,
		parseYearMonth,
		shiftDateString,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import type { ClassJournalStudent } from '#lib/features/journals/types.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const todayWib = toWibDateString();
	const currentMonth = parseYearMonth(todayWib);
	const defaultFrom = getMonthRange(currentMonth.year, currentMonth.month).from;
	const last7From = shiftDateString(todayWib, -6);
	const last14From = shiftDateString(todayWib, -13);
	const last30From = shiftDateString(todayWib, -29);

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

	let exportUrl = $derived(getSummaryExportUrl(from, to));
	let printUrl = $derived(
		`/journals/habit/summary/print?${new URLSearchParams({ from, to }).toString()}`,
	);
	const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
	});

	function safeParseDate(iso: string): DateValue | undefined {
		if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
		try {
			return parseDate(iso);
		} catch {
			return undefined;
		}
	}

	function formatShortIso(iso: string): string {
		const parsed = new Date(`${iso}T12:00:00+07:00`);
		return Number.isNaN(parsed.getTime())
			? iso
			: shortDateFormatter.format(parsed);
	}

	let customOpen = $state(false);
	let calendarRange = $state<DateRange>({ start: undefined, end: undefined });

	$effect(() => {
		calendarRange = {
			start: safeParseDate(from),
			end: safeParseDate(to),
		};
	});

	let activeTab = $derived(
		to !== todayWib
			? 'custom'
			: from === last7From
				? '7d'
				: from === last14From
					? '14d'
					: from === last30From
						? '30d'
						: from === defaultFrom
							? 'this_month'
							: 'custom',
	);

	let customLabel = $derived(
		activeTab === 'custom'
			? `${formatShortIso(from)} – ${formatShortIso(to)}`
			: 'Custom',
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

	function handleTabChange(next: string) {
		if (next === 'custom') {
			customOpen = true;
			return;
		}
		customOpen = false;
		if (next === '7d') void updateRange(last7From, todayWib);
		else if (next === '14d') void updateRange(last14From, todayWib);
		else if (next === '30d') void updateRange(last30From, todayWib);
		else if (next === 'this_month') void updateRange(defaultFrom, todayWib);
	}

	function handleCalendarRange(next: DateRange) {
		calendarRange = next;
		const nextFrom = next.start ? next.start.toString() : '';
		const nextTo = next.end ? next.end.toString() : '';
		if (nextFrom && nextTo) {
			customOpen = false;
			void updateRange(nextFrom, nextTo);
		}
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

<Seo
	title="Rekap Jurnal"
	description="Rekap poin dan progres jurnal kebiasaan siswa XI RPL."
	noindex
/>

<div class="w-full">
	<PageHero
		pill="Summary"
		title="Rekap Jurnal"
		desc="Ringkasan aktivitas jurnal dan perkembangan seluruh anggota kelas."
	>
		{#snippet actions()}
			{#if !selectedMember}
				<Button
					variant="secondary"
					size="icon"
					href={exportUrl}
					aria-label="Unduh XLSX"
					title="Unduh XLSX"
				>
					<IconDownload stroke={2} />
				</Button>
				<Button
					variant="outline"
					size="icon"
					href={printUrl}
					aria-label="Cetak PDF"
					title="Cetak PDF"
				>
					<IconPrinter stroke={2} />
				</Button>
			{/if}
		{/snippet}
		{#if !selectedMember}
			<div class="hidden flex-wrap items-center gap-2 sm:flex">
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

	<div class="mt-5 mb-6 flex flex-wrap items-center justify-end gap-3">
		<Tabs.Root value={activeTab} onValueChange={handleTabChange}>
			<Tabs.List>
				<Tabs.Trigger value="7d">7h</Tabs.Trigger>
				<Tabs.Trigger value="14d">14h</Tabs.Trigger>
				<Tabs.Trigger value="30d">30h</Tabs.Trigger>
				<Tabs.Trigger value="this_month">Bulan ini</Tabs.Trigger>
				<Popover.Root bind:open={customOpen}>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger
								{...props}
								value="custom"
								onclick={() => (customOpen = true)}
							>
								{customLabel}
							</Tabs.Trigger>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content align="end" class="w-auto p-0">
						<RangeCalendar
							value={calendarRange}
							captionLayout="dropdown"
							onValueChange={handleCalendarRange}
						/>
					</Popover.Content>
				</Popover.Root>
			</Tabs.List>
		</Tabs.Root>
	</div>

	<JournalClassSummary
		{from}
		{to}
		{selectedMember}
		onSelectMember={(student) => void handleSelectMember(student)}
		onBackMember={() => void handleBackMember()}
	/>
</div>
