<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';
import { Input } from '#lib/components/ui/input/index.ts';
import { cn } from '#lib/utils.ts';

let {
  value = $bindable(),
  ref = $bindable(null),
  class: className,
  ...restProps
}: Omit<HTMLInputAttributes, 'value'> & {
  ref?: HTMLInputElement | null;
  value?: string | number | null;
} = $props();
</script>

<Input
  bind:ref
  bind:value
  data-slot="sidebar-input"
  data-sidebar="input"
  class={cn('h-8 w-full bg-background shadow-none', className)}
  {...restProps}
/>
