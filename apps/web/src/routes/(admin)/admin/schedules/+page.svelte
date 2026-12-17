<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import AdminSchedules from '#lib/features/admin/AdminSchedules.svelte';
</script>

<svelte:head>
  <title>Jadwal Pelajaran | {SITE_NAME}</title>
  <meta name="description" content={`Kelola jadwal pelajaran ${SITE_NAME}`} />
</svelte:head>

<AdminSchedules />
