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
}: AlertDialogPrimitive.ActionProps = $props();
</script>

{#if child}
  <AlertDialogPrimitive.Action
    bind:ref
    data-slot="alert-dialog-action"
    class={cn(className)}
    {child}
    {...restProps}
  />
{:else}
  <AlertDialogPrimitive.Action
    bind:ref
    data-slot="alert-dialog-action"
    class={cn(buttonVariants(), className)}
    {...restProps}
  >
    {@render children?.()}
  </AlertDialogPrimitive.Action>
{/if}
