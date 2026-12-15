<script lang="ts">
import { Tooltip as TooltipPrimitive } from 'bits-ui';
import { setContext } from 'svelte';
import { TOOLTIP_PROVIDER_CTX } from './context.ts';

setContext(TOOLTIP_PROVIDER_CTX, true);

let {
  delayDuration = 0,
  children,
  ...restProps
}: TooltipPrimitive.ProviderProps = $props();
</script>

<TooltipPrimitive.Provider {delayDuration} {...restProps}>
  {@render children?.()}
</TooltipPrimitive.Provider>
