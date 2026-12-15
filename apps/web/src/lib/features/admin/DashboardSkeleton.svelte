<script lang="ts">
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';

let { bare = false }: { bare?: boolean } = $props();

const CARDS = ['skor', 'streak', 'telat', 'perhatian'] as const;
</script>

{#snippet body()}
  <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
    {#each CARDS as k (k)}
      <Skeleton class="h-24 rounded-xl" />
    {/each}
  </div>
  <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
    <Skeleton class="h-72 rounded-xl lg:col-span-2" />
    <Skeleton class="h-72 rounded-xl" />
  </div>
  <Skeleton class="mt-6 h-96 rounded-xl" />
{/snippet}

{#if bare}
  {@render body()}
{:else}
  <div class="bg-background min-h-screen">
    <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton class="mb-8 h-10 w-64 rounded-xl" />
      {@render body()}
    </div>
  </div>
{/if}
