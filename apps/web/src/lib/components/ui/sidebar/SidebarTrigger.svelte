<script lang="ts">
import PanelLeftIcon from '@lucide/svelte/icons/panel-left';
import { Button, type ButtonProps } from '#lib/components/ui/button/index.ts';
import { cn } from '#lib/utils.ts';
import { useSidebar } from './context.svelte.ts';

let { class: className, onclick, ...restProps }: ButtonProps = $props();

const sidebar = useSidebar();
</script>

<Button
  data-sidebar="trigger"
  data-slot="sidebar-trigger"
  variant="ghost"
  size="icon-sm"
  class={cn(className)}
  onclick={(event) => {
    onclick?.(event);
    sidebar.toggleSidebar();
  }}
  {...restProps}
>
  <PanelLeftIcon />
  <span class="sr-only">Toggle Sidebar</span>
</Button>
