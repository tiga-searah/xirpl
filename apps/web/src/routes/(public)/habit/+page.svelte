<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import HabitNotifications from '#lib/components/shared/HabitNotifications.svelte';
import HabitJournal from '#lib/features/habit/HabitJournal.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Jurnal Kebiasaan | {SITE_NAME}</title>
  <meta name="description" content={`Journal Habit ${SITE_NAME} of Skansaka`} />
</svelte:head>

<HabitNotifications user={data.user} />
<HabitJournal user={data.user} />
