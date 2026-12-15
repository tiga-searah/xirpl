<script lang="ts">
import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

let {
  ref = $bindable(null),
  children,
  child,
  ...restProps
}: DropdownMenuPrimitive.TriggerProps = $props();
</script>

{#if child}
  <DropdownMenuPrimitive.Trigger
    bind:ref
    data-slot="dropdown-menu-trigger"
    {child}
    {...restProps}
  />
{:else}
  <DropdownMenuPrimitive.Trigger
    bind:ref
    data-slot="dropdown-menu-trigger"
    {...restProps}
  >
    {@render children?.()}
  </DropdownMenuPrimitive.Trigger>
{/if}
