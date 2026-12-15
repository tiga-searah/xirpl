<script lang="ts">
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
</script>

<div aria-hidden="true">
  <div class="grid gap-4 sm:grid-cols-3 sm:items-end">
    <Skeleton class="order-1 h-64 rounded-3xl sm:order-0" />
    <Skeleton class="order-2 h-54 rounded-3xl sm:order-0" />
    <Skeleton class="order-3 h-48 rounded-3xl sm:order-0" />
  </div>
  <Skeleton class="mt-8 h-24 rounded-3xl" />
  <div class="mt-4 space-y-2">
    {#each [1, 2, 3] as i (i)}
      <Skeleton class="h-12 rounded-2xl" />
    {/each}
  </div>
</div>
