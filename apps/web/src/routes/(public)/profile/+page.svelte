<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import api from '#lib/client/api.ts';
import { fmtMonth } from '#lib/constants/habit-data.ts';
import type { JournalRecap, StreakData } from '#lib/types/habit.ts';
import ProfileHeader from '#lib/features/profile/ProfileHeader.svelte';
import ProfileMedals from '#lib/features/profile/ProfileMedals.svelte';
import ProfileSettings from '#lib/features/profile/ProfileSettings.svelte';
import ProfileStats from '#lib/features/profile/ProfileStats.svelte';

let { data } = $props();

let loading = $state(true);
let streak = $state<StreakData | null>(null);
let journalRecap = $state<JournalRecap | null>(null);
let rank = $state<number | null>(null);
let totalStudents = $state(0);

$effect(() => {
  const userId = data.user.id;
  const month = fmtMonth(new Date());
  let alive = true;
  loading = true;

  Promise.allSettled([
    api.checkins.streak.get(),
    api.journals.recap.get({ query: { month } }),
    api.leaderboard.get({ query: { month } }),
  ])
    .then(([streakRes, journalRes, boardRes]) => {
      if (!alive) return;

      if (streakRes.status === 'fulfilled') {
        streak = streakRes.value.data?.data ?? null;
      }
      if (journalRes.status === 'fulfilled') {
        journalRecap = journalRes.value.data?.data ?? null;
      }
      if (boardRes.status === 'fulfilled') {
        const entries = boardRes.value.data?.data.entries ?? [];
        totalStudents = entries.length;
        const found = entries.find((e) => e.user_id === userId);
        rank = found?.rank ?? null;
      }
    })
    .finally(() => {
      if (alive) loading = false;
    });

  return () => {
    alive = false;
  };
});
</script>

<svelte:head>
  <title>Profil | {SITE_NAME}</title>
</svelte:head>

<div class="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
  <ProfileHeader user={data.user} />

  <ProfileStats
    {loading}
    {streak}
    {journalRecap}
    {rank}
    {totalStudents}
  />

  <ProfileMedals />

  <ProfileSettings user={data.user} />
</div>
