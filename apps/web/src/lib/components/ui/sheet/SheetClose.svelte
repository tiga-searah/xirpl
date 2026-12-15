<script lang="ts">
import { Dialog as SheetPrimitive } from 'bits-ui';

let {
  ref = $bindable(null),
  children,
  child,
  ...restProps
}: SheetPrimitive.CloseProps = $props();
</script>

{#if child}
  <SheetPrimitive.Close
    bind:ref
    data-slot="sheet-close"
    {child}
    {...restProps}
  />
{:else}
  <SheetPrimitive.Close bind:ref data-slot="sheet-close" {...restProps}>
    {@render children?.()}
  </SheetPrimitive.Close>
{/if}
