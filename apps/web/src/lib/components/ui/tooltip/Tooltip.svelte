<script lang="ts">
import { Tooltip as TooltipPrimitive } from 'bits-ui';
import { hasContext, type Snippet } from 'svelte';
import { TOOLTIP_PROVIDER_CTX } from './context.ts';

const hasProvider = hasContext(TOOLTIP_PROVIDER_CTX);

let {
  open = $bindable(false),
  children,
  ...restProps
}: Omit<TooltipPrimitive.RootProps, 'children'> & {
  children?: Snippet;
} = $props();
</script>

{#if hasProvider}
  <TooltipPrimitive.Root bind:open {...restProps}>
    {@render children?.()}
  </TooltipPrimitive.Root>
{:else}
  <TooltipPrimitive.Provider delayDuration={0}>
    <TooltipPrimitive.Root bind:open {...restProps}>
      {@render children?.()}
    </TooltipPrimitive.Root>
  </TooltipPrimitive.Provider>
{/if}
