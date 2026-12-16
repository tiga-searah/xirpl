<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import api from '#lib/client/api.ts';
import { fmtMonth } from '#lib/constants/habit-data.ts';
import ProfileHeader from '#lib/features/profile/ProfileHeader.svelte';
import ProfileMedals from '#lib/features/profile/ProfileMedals.svelte';
import ProfileStats from '#lib/features/profile/ProfileStats.svelte';

let { data } = $props();

let loading = $state(true);
let rank = $state<number | null>(null);
let totalStudents = $state(0);
let points = $state<number | null>(null);
let streak = $state<number | null>(null);

const displayName = $derived(
  data.profileUser.display_name?.trim() || data.profileUser.username,
);

$effect(() => {
  const userId = data.profileUser.id;
  const month = fmtMonth(new Date());
  let alive = true;
  loading = true;

  api.leaderboard
    .get({ query: { month } })
    .then(({ data: res }) => {
      if (!alive) return;
      const entries = res?.data.entries ?? [];
      totalStudents = entries.length;
      const found = entries.find((e) => e.user_id === userId);
      rank = found?.rank ?? null;
      points = found?.points ?? null;
      streak = found?.streak ?? null;
    })
    .catch(() => {})
    .finally(() => {
      if (alive) loading = false;
    });

  return () => {
    alive = false;
  };
});
</script>

<svelte:head>
  <title>{displayName} | {SITE_NAME}</title>
</svelte:head>

<div class="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
  <ProfileHeader user={data.profileUser} readonly />

  <ProfileStats
    {loading}
    streak={null}
    {rank}
    {totalStudents}
    pointsOverride={points}
    streakOverride={streak}
  />

  <ProfileMedals />
</div>
