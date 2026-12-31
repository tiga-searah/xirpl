<script lang="ts">
	import IconChartPie from '@tabler/icons-svelte-runes/icons/chart-pie';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import JournalCalendarPanel from '#lib/features/journals/JournalCalendarPanel.svelte';
	import JournalEditor from '#lib/features/journals/JournalEditor.svelte';
	import {
		formatJournalDateHeading,
		isValidDateString,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const auth = getAuthContext();
	const todayWib = toWibDateString();

	let refreshKey = $state(0);
	let selectedDate = $derived.by(() => {
		const raw = page.url.searchParams.get('date');
		if (isValidDateString(raw) && raw <= todayWib) {
			return raw;
		}
		return todayWib;
	});
	let canViewSummary = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'journals.class.summary',
		),
	);

	async function selectDate(nextDate: string) {
		const params = new URLSearchParams(page.url.search);
		if (nextDate === todayWib) params.delete('date');
		else params.set('date', nextDate);
		const query = params.toString();
		await goto(query ? `/journals/habit?${query}` : '/journals/habit', {
			replaceState: true,
		});
	}
</script>

<Seo
	title="Jurnal"
	description="Jurnal kebiasaan harian siswa XI RPL — ibadah, olahraga, dan belajar."
	noindex
/>

<div class="flex flex-col gap-8">
	<div class="anim-enter">
		<PageHero
			pill="Habit"
			title="Jurnal Kebiasaan"
			desc={formatJournalDateHeading(selectedDate)}
		>
			{#if canViewSummary}
				<Button
					variant="secondary"
					href="/journals/habit/summary"
					class="shrink-0"
				>
					<IconChartPie data-icon="inline-start" stroke={2} />
					Rekap Jurnal
				</Button>
			{/if}
		</PageHero>
	</div>

	<div
		class="anim-stagger flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-12 lg:gap-y-10"
	>
		<div class="order-2 lg:order-none lg:col-start-1 lg:row-start-1">
			<JournalEditor
				date={selectedDate}
				onSaved={() => (refreshKey += 1)}
				onResetToday={() => void selectDate(todayWib)}
			/>
		</div>
		<aside
			class="contents lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-6 lg:self-start"
		>
			<JournalCalendarPanel
				{selectedDate}
				{refreshKey}
				onSelectDate={(date: string) => void selectDate(date)}
			/>
		</aside>
	</div>
</div>
