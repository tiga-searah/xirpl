<script lang="ts">
import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  class: className,
  inset = false,
  children,
  ...restProps
}: DropdownMenuPrimitive.SubTriggerProps & {
  inset?: boolean;
} = $props();
</script>

<DropdownMenuPrimitive.SubTrigger
  bind:ref
  data-slot="dropdown-menu-sub-trigger"
  data-inset={inset ? '' : undefined}
  class={cn(
    "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground not-data-[variant=destructive]:data-[highlighted]:**:text-accent-foreground data-inset:pl-7 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
  <IconChevronRight class="ml-auto" />
</DropdownMenuPrimitive.SubTrigger>
