<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
import type { Snippet } from 'svelte';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  class: className,
  inset = false,
  children: itemChildren,
  ...restProps
}: Omit<DropdownMenuPrimitive.RadioItemProps, 'children'> & {
  inset?: boolean;
  children?: Snippet;
} = $props();
</script>

<DropdownMenuPrimitive.RadioItem
  bind:ref
  data-slot="dropdown-menu-radio-item"
  data-inset={inset ? '' : undefined}
  class={cn(
    "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[highlighted]:**:text-accent-foreground data-inset:pl-7 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
    className,
  )}
  {...restProps}
>
  {#snippet children({ checked })}
    <span
      class="pointer-events-none absolute right-2 flex items-center justify-center"
      data-slot="dropdown-menu-radio-item-indicator"
    >
      {#if checked}
        <IconCheck />
      {/if}
    </span>
    {@render itemChildren?.()}
  {/snippet}
</DropdownMenuPrimitive.RadioItem>
