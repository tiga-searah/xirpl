<script lang="ts">
import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
import { buttonVariants } from '#lib/components/ui/button/index.ts';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  class: className,
  children,
  child,
  ...restProps
}: AlertDialogPrimitive.CancelProps = $props();
</script>

{#if child}
  <AlertDialogPrimitive.Cancel
    bind:ref
    data-slot="alert-dialog-cancel"
    class={cn(className)}
    {child}
    {...restProps}
  />
{:else}
  <AlertDialogPrimitive.Cancel
    bind:ref
    data-slot="alert-dialog-cancel"
    class={cn(buttonVariants({ variant: 'outline' }), className)}
    {...restProps}
  >
    {@render children?.()}
  </AlertDialogPrimitive.Cancel>
{/if}
