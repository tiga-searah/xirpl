<script lang="ts">
import { cn } from '#lib/utils.ts';

let {
  title,
  desc,
}: {
  title: string;
  desc?: string | string[];
} = $props();

const descriptions = $derived(Array.isArray(desc) ? desc : desc ? [desc] : []);
</script>

<header class="mb-6">
  <h2
    class="font-display text-foreground text-2xl font-extrabold tracking-wide uppercase md:text-3xl lg:text-4xl"
  >
    {title}
  </h2>
  {#if descriptions.length > 0}
    <div class="flex flex-col">
      {#each descriptions as d, i (i)}
        <p
          class={cn(
            'text-muted-foreground text-sm font-medium md:text-base',
            i > 0 && 'opacity-80',
          )}
        >
          {d}
        </p>
      {/each}
    </div>
  {/if}
</header>
