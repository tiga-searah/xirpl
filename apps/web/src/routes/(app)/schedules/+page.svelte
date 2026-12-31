<script lang="ts">
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import DutySchedulePanel from '#lib/features/schedules/DutySchedulePanel.svelte';
	import LessonsSchedulePanel from '#lib/features/schedules/LessonsSchedulePanel.svelte';
	import ScheduleSlotsPanel from '#lib/features/schedules/ScheduleSlotsPanel.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const initialTab = page.url.searchParams.get('tab');
	let activeTab = $state(
		initialTab === 'slots' || initialTab === 'duty' ? initialTab : 'lessons',
	);

	function handleTabChange(next: string) {
		if (next !== 'lessons' && next !== 'slots' && next !== 'duty') return;
		activeTab = next;
		const url = new URL(page.url);
		if (next === 'lessons') url.searchParams.delete('tab');
		else url.searchParams.set('tab', next);
		void goto(`${url.pathname}${url.search}`, {
			replace: true,
			shallow: true,
			reset: false,
		});
	}
</script>

<Seo
	title="Jadwal"
	description="Jadwal pelajaran, jam istirahat, dan jadwal piket kelas XI RPL SMK N 1 Kandeman."
/>

<Tabs.Root
	value={activeTab}
	onValueChange={handleTabChange}
	class="flex flex-col gap-8"
>
	<PageHero
		pill="Schedule"
		title="Jadwal Kelas"
		desc="Jadwal pelajaran, jam bel harian, dan piket kelas"
	>
		<Tabs.List class="w-full bg-card/85 dark:bg-secondary/85 sm:w-auto">
			<Tabs.Trigger value="lessons" class="flex-1 sm:flex-none">
				Pelajaran
			</Tabs.Trigger>
			<Tabs.Trigger value="slots" class="flex-1 sm:flex-none">
				Jam Bel
			</Tabs.Trigger>
			<Tabs.Trigger value="duty" class="flex-1 sm:flex-none">
				Piket
			</Tabs.Trigger>
		</Tabs.List>
	</PageHero>

	<Tabs.Content value="lessons">
		<LessonsSchedulePanel />
	</Tabs.Content>

	<Tabs.Content value="slots">
		<ScheduleSlotsPanel />
	</Tabs.Content>

	<Tabs.Content value="duty">
		<DutySchedulePanel />
	</Tabs.Content>
</Tabs.Root>
