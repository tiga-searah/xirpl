<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { animatedImage } from '#lib/assets/images.ts';
import { getDayTheme } from '#lib/day-theme.ts';
import AdminDashboard from '#lib/features/admin/AdminDashboard.svelte';

let { data } = $props();

let isYellow = $state(false);

$effect(() => {
  isYellow = getDayTheme() === 'yellow';
});
</script>

<svelte:head>
  <title>Dasbor Kebiasaan | {SITE_NAME}</title>
  <meta name="description" content={`Rekap kebiasaan seluruh anggota ${SITE_NAME}`} />
</svelte:head>

<div class="relative">
  {#if isYellow}
    <img
      src={animatedImage('/images/nailong-11.webp')}
      alt="Nailong"
      width="120"
      height="120"
      class="pointer-events-none fixed right-6 bottom-6 z-40 hidden w-20 drop-shadow-[0_8px_16px_rgba(10,37,64,0.25)] sm:block"
    />
  {/if}
  <AdminDashboard user={data.user} />
</div>
