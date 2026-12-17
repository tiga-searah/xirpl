<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';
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

<div in:fly={{ y: 12, duration: 240, easing: cubicOut }}>
  <BazzarOrdersView user={data.user} />
</div>
