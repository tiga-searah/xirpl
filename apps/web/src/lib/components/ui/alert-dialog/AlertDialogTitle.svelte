<script lang="ts">
import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  class: className,
  children,
  ...restProps
}: AlertDialogPrimitive.TitleProps = $props();
</script>

<AlertDialogPrimitive.Title
  bind:ref
  data-slot="alert-dialog-title"
  class={cn('font-display text-xl font-extrabold', className)}
  {...restProps}
>
  {@render children?.()}
</AlertDialogPrimitive.Title>
