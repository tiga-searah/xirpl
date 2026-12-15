<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import LeaderboardBoard from '#lib/features/leaderboard/LeaderboardBoard.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Papan Peringkat | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Habit leaderboard ${SITE_NAME} of Skansaka`}
  />
</svelte:head>

<LeaderboardBoard user={data.user} />
