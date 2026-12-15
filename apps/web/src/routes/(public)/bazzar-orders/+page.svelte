<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import BazzarOrdersView from '#lib/features/bazzar-orders/BazzarOrdersView.svelte';

let { data } = $props();
</script>

<svelte:head>
  <title>Pesanan Bazzar | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Daftar pesanan kantin bazzar ${SITE_NAME}`}
  />
</svelte:head>

<BazzarOrdersView user={data.user} />
