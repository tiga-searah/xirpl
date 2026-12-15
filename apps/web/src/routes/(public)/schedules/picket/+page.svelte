<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import PageHero from '#lib/components/shared/PageHero.svelte';
import { picketSchedule } from '#lib/constants/picket-schedule.ts';
import PicketCard from '#lib/features/schedules/PicketCard.svelte';
import { cn } from '#lib/utils.ts';
</script>

<svelte:head>
  <title>Jadwal Piket | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Picket schedule of ${SITE_NAME} of Skansaka`}
  />
</svelte:head>

<div class="bg-background min-h-screen p-4 transition-colors duration-300 sm:p-6 lg:p-8">
  <div class="mx-auto max-w-7xl">
    <div class="hero-enter">
      <PageHero
        pill="Piket"
        title="Jadwal Piket"
        desc="Pembagian tugas piket kebersihan kelas setiap hari untuk Kelas XI RPL SMKN 1 Kandeman."
      />
    </div>

    <!-- pt-12 leaves room for the mascot hanging above each card. -->
    <div class="grid items-stretch gap-5 pt-12 sm:grid-cols-2 lg:grid-cols-6">
      {#each picketSchedule as item (item.day)}
        <div
          class={cn(
            'lg:col-span-2',
            item.day === 'Kamis' && 'lg:col-start-2',
            item.day === 'Jumat' && 'lg:col-start-4',
          )}
        >
          <PicketCard {item} />
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
@keyframes hero-enter {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-enter {
  animation: hero-enter 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
}
</style>
