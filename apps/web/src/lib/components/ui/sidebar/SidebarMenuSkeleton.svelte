<script lang="ts">
import type { HTMLAttributes } from 'svelte/elements';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  showIcon = false,
  ...restProps
}: HTMLAttributes<HTMLDivElement> & {
  showIcon?: boolean;
} = $props();

const uid = $props.id();
let hash = 0;
for (let i = 0; i < uid.length; i++) {
  hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
}
const width = `${50 + (hash % 40)}%`;
</script>

<div
  data-slot="sidebar-menu-skeleton"
  data-sidebar="menu-skeleton"
  class={cn('flex h-8 items-center gap-2 rounded-md px-2', className)}
  {...restProps}
>
  {#if showIcon}
    <Skeleton class="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />
  {/if}
  <Skeleton
    class="h-4 max-w-(--skeleton-width) flex-1"
    data-sidebar="menu-skeleton-text"
    style="--skeleton-width: {width};"
  />
</div>
