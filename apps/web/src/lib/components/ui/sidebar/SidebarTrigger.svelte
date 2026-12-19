<script lang="ts">
import IconLayoutSidebar from '@tabler/icons-svelte-runes/icons/layout-sidebar';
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
  <IconLayoutSidebar />
  <span class="sr-only">Toggle Sidebar</span>
</Button>
