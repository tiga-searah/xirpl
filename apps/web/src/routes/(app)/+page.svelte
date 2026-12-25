<script lang="ts">
	import ActiveQuestsCard from '#lib/features/home/ActiveQuestsCard.svelte';
	import AlbumPreviewCard from '#lib/features/home/AlbumPreviewCard.svelte';
	import CheckinCard from '#lib/features/home/CheckinCard.svelte';
	import DueAssignmentsCard from '#lib/features/home/DueAssignmentsCard.svelte';
	import HomeBanner from '#lib/features/home/HomeBanner.svelte';
	import JournalScoreCard from '#lib/features/home/JournalScoreCard.svelte';
	import LatestAnnouncementCard from '#lib/features/home/LatestAnnouncementCard.svelte';
	import TodayScheduleCard from '#lib/features/home/TodayScheduleCard.svelte';

	let refreshKey = $state(0);
</script>

<svelte:head>
	<title>Beranda | XI RPL</title>
</svelte:head>

<HomeBanner />

<div
	class="anim-stagger mx-auto flex w-full max-w-360 flex-col gap-10 px-4 pt-8 pb-16 sm:px-6 lg:px-8"
>
	<TodayScheduleCard />

	<section class="grid gap-6 lg:grid-cols-2">
		<CheckinCard onCheckedIn={() => (refreshKey += 1)} />
		<JournalScoreCard {refreshKey} />
	</section>

	<AlbumPreviewCard />

	<div class="grid gap-10 md:grid-cols-2">
		<DueAssignmentsCard />
		<ActiveQuestsCard {refreshKey} />
	</div>

	<LatestAnnouncementCard />
</div>
