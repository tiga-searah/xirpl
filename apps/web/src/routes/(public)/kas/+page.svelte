<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';
import KasSpreadsheet from '#lib/features/kas/KasSpreadsheet.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Kas Kelas | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Catatan kas mingguan transparan kelas ${SITE_NAME}`}
  />
</svelte:head>

<div in:fly={{ y: 12, duration: 240, easing: cubicOut }}>
  <KasSpreadsheet
    user={data.user}
    students={data.students}
    payments={data.payments}
    kasDay={data.kasDay}
    studentsError={data.studentsError}
  />
</div>
