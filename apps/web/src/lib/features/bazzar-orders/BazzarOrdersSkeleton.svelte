<script lang="ts">
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';

let { canManage = false }: { canManage?: boolean } = $props();
</script>

<main
  class="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6"
  role="status"
  aria-label="Memuat pesanan bazzar"
>
  <Skeleton class="h-40 rounded-3xl" />
  {#if canManage}
    <Skeleton class="h-72 rounded-3xl" />
  {/if}
  <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {#each [0, 1, 2, 3] as i (i)}
      <Skeleton class="h-20 rounded-2xl" />
    {/each}
  </div>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <Skeleton class="h-8 w-44 rounded-xl" />
      <Skeleton class="h-9 w-20 rounded-xl" />
    </div>
    <div class="grid gap-3 md:grid-cols-2">
      {#each [0, 1, 2, 3] as i (i)}
        <Skeleton class="h-44 rounded-2xl" />
      {/each}
    </div>
  </div>
</main>
