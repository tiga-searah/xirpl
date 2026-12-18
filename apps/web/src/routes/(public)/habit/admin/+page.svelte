<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import AdminDashboard from '#lib/features/admin/AdminDashboard.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Rekap Kebiasaan Kelas | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Rekap kebiasaan kelas ${SITE_NAME} SMKN 1 Kandeman.`}
  />
</svelte:head>

<AdminDashboard user={data.user} />
