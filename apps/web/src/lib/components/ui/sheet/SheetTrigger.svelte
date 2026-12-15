<script lang="ts">
import { Dialog as SheetPrimitive } from 'bits-ui';

let {
  ref = $bindable(null),
  children,
  child,
  ...restProps
}: SheetPrimitive.TriggerProps = $props();
</script>

{#if child}
  <SheetPrimitive.Trigger
    bind:ref
    data-slot="sheet-trigger"
    {child}
    {...restProps}
  />
{:else}
  <SheetPrimitive.Trigger bind:ref data-slot="sheet-trigger" {...restProps}>
    {@render children?.()}
  </SheetPrimitive.Trigger>
{/if}
