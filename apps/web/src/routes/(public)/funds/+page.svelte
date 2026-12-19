<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import KasSpreadsheet from '#lib/features/funds/KasSpreadsheet.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Kas Kelas | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Catatan kas mingguan transparan kelas ${SITE_NAME}`}
  />
</svelte:head>

<KasSpreadsheet
  user={data.user}
  students={data.students}
  payments={data.payments}
  transactions={data.transactions}
  kasDay={data.kasDay}
  kasAmount={data.kasAmount}
  studentsError={data.studentsError}
/>
