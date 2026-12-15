<script lang="ts">
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> =
  $props();
</script>

<div
  data-slot="skeleton"
  class={cn('animate-pulse rounded-md bg-muted', className)}
  {...restProps}
></div>
