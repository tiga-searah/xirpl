<script lang="ts">
import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';

let {
  ref = $bindable(null),
  children,
  child,
  ...restProps
}: AlertDialogPrimitive.TriggerProps = $props();
</script>

{#if child}
  <AlertDialogPrimitive.Trigger
    bind:ref
    data-slot="alert-dialog-trigger"
    {child}
    {...restProps}
  />
{:else}
  <AlertDialogPrimitive.Trigger
    bind:ref
    data-slot="alert-dialog-trigger"
    {...restProps}
  >
    {@render children?.()}
  </AlertDialogPrimitive.Trigger>
{/if}
