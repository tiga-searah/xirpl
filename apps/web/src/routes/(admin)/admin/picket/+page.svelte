<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import AdminPicket from '#lib/features/admin/AdminPicket.svelte';
</script>

<svelte:head>
  <title>Jadwal Piket | {SITE_NAME}</title>
  <meta name="description" content={`Kelola jadwal piket ${SITE_NAME}`} />
</svelte:head>

<AdminPicket />
