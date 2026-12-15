<script lang="ts">
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
</script>

<div class="bg-background min-h-screen">
  <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <Skeleton class="h-10 w-56 rounded-xl" />
    <Skeleton class="mt-3 h-5 w-80 max-w-full rounded-lg" />
    <div class="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div class="rounded-2xl border border-border/70 p-6 dark:border-border">
        <Skeleton class="h-7 w-40 rounded-lg" />
        <div class="mt-6 space-y-5">
          {#each [1, 2, 3, 4] as item (item)}
            <div
              class="space-y-3 border-t border-border/70 pt-5 first:border-0 first:pt-0 dark:border-border"
            >
              <Skeleton class="h-5 w-36 rounded-md" />
              <Skeleton class="h-10 w-full rounded-xl" />
            </div>
          {/each}
        </div>
      </div>
      <div class="space-y-8">
        <Skeleton class="h-80 rounded-2xl" />
        <Skeleton class="h-72 rounded-2xl" />
        <Skeleton class="h-96 rounded-2xl" />
      </div>
    </div>
  </div>
</div>
