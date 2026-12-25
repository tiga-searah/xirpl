<script lang="ts">
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import DutySchedulePanel from '#lib/features/schedules/DutySchedulePanel.svelte';
	import LessonsSchedulePanel from '#lib/features/schedules/LessonsSchedulePanel.svelte';
	import ScheduleSlotsPanel from '#lib/features/schedules/ScheduleSlotsPanel.svelte';

	let activeTab = $state('lessons');
</script>

<svelte:head>
	<title>Jadwal · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Schedule"
		title="Jadwal Kelas"
		desc="Jadwal pelajaran, piket kelas, dan jam bel harian"
	>
		<XiRplMascot
			pose="happy"
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<Tabs.Root bind:value={activeTab} class="anim-enter gap-6">
		<Tabs.List>
			<Tabs.Trigger value="lessons">Pelajaran</Tabs.Trigger>
			<Tabs.Trigger value="duty">Piket</Tabs.Trigger>
			<Tabs.Trigger value="slots">Jam Bel</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="lessons">
			<LessonsSchedulePanel />
		</Tabs.Content>

		<Tabs.Content value="duty">
			<DutySchedulePanel />
		</Tabs.Content>

		<Tabs.Content value="slots">
			<ScheduleSlotsPanel />
		</Tabs.Content>
	</Tabs.Root>
</div>
