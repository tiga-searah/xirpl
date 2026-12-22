<script lang="ts">
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import DutySchedulePanel from '#lib/features/schedules/DutySchedulePanel.svelte';
	import LessonsSchedulePanel from '#lib/features/schedules/LessonsSchedulePanel.svelte';

	let activeTab = $state('lessons');
</script>

<svelte:head>
	<title>Jadwal · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Jadwal"
		title="Jadwal Kelas"
		desc="Jadwal pelajaran mingguan dan pembagian regu piket kebersihan kelas."
	/>

	<Tabs.Root bind:value={activeTab} class="gap-6">
		<Tabs.List>
			<Tabs.Trigger value="lessons">Pelajaran</Tabs.Trigger>
			<Tabs.Trigger value="duty">Piket</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="lessons">
			<LessonsSchedulePanel />
		</Tabs.Content>

		<Tabs.Content value="duty">
			<DutySchedulePanel />
		</Tabs.Content>
	</Tabs.Root>
</div>
