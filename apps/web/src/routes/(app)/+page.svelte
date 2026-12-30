<script lang="ts">
	import ActiveQuestsCard from '#lib/features/home/ActiveQuestsCard.svelte';
	import AlbumPreviewCard from '#lib/features/home/AlbumPreviewCard.svelte';
	import CheckinCard from '#lib/features/home/CheckinCard.svelte';
	import DueAssignmentsCard from '#lib/features/home/DueAssignmentsCard.svelte';
	import HomeBanner from '#lib/features/home/HomeBanner.svelte';
	import JournalScoreCard from '#lib/features/home/JournalScoreCard.svelte';
	import LatestAnnouncementCard from '#lib/features/home/LatestAnnouncementCard.svelte';
	import TodayDutyCard from '#lib/features/home/TodayDutyCard.svelte';
	import TodayScheduleCard from '#lib/features/home/TodayScheduleCard.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();
	let refreshKey = $state(0);

	let canCheckin = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'checkins.create'),
	);
	let canSubmitJournal = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'journals.submit'),
	);
	let canViewQuests = $derived(
		auth.user?.role === 'student' || auth.user?.role === 'admin',
	);
</script>

<svelte:head>
	<title>Beranda | XI RPL</title>
</svelte:head>

<HomeBanner />

<div
	class="anim-stagger mx-auto flex w-full max-w-360 flex-col gap-10 px-4 pt-8 sm:px-6 lg:px-8"
>
	{#if canCheckin || canSubmitJournal}
		<section class="grid min-w-0 gap-6 lg:grid-cols-2">
			{#if canCheckin}
				<CheckinCard onCheckedIn={() => (refreshKey += 1)} />
			{/if}
			{#if canSubmitJournal}
				<JournalScoreCard {refreshKey} />
			{/if}
		</section>
	{/if}

	<TodayScheduleCard />

	<TodayDutyCard />

	<AlbumPreviewCard />

	{#if auth.user}
		<div class="grid min-w-0 gap-10 md:grid-cols-2">
			<DueAssignmentsCard />
			{#if canViewQuests}
				<ActiveQuestsCard {refreshKey} />
			{/if}
		</div>

		<LatestAnnouncementCard />
	{/if}
</div>
