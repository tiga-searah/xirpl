<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import { Checkbox as CheckboxPrimitive } from 'bits-ui';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  checked = $bindable(false),
  indeterminate = $bindable(false),
  class: className,
  ...restProps
}: Omit<CheckboxPrimitive.RootProps, 'children'> = $props();
</script>

<CheckboxPrimitive.Root
  bind:ref
  bind:checked
  bind:indeterminate
  data-slot="checkbox"
  class={cn(
    'peer size-5 shrink-0 rounded-md border-2 border-input transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
    className,
  )}
  {...restProps}
>
  {#snippet children({ checked: isChecked })}
    <span
      data-slot="checkbox-indicator"
      class="flex items-center justify-center text-current transition-none"
    >
      {#if isChecked}
        <IconCheck class="size-5" stroke={3} />
      {/if}
    </span>
  {/snippet}
</CheckboxPrimitive.Root>
