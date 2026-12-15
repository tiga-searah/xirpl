<script lang="ts">
import AlignRightIcon from '@lucide/svelte/icons/align-right';
import { SITE_NAME } from '@xirpl/shared';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#lib/components/ui/sidebar/index.ts';
import { ADMIN_SIDEBAR_GROUPS } from '#lib/constants/navigation.ts';
import { cn } from '#lib/utils.ts';
import { page } from '$app/state';
import SidebarActiveIndicator from './SidebarActiveIndicator.svelte';

const activeText =
  'text-brand-blue hover:bg-transparent hover:text-brand-blue data-active:bg-transparent dark:text-green-300 dark:hover:text-green-300';
const activeFallback =
  'bg-pastel-green border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)] data-active:bg-pastel-green dark:bg-green-500/20';

const itemBase =
  'relative z-10 h-11 rounded-2xl border-2 border-transparent text-base font-extrabold transition-colors duration-200';

const sb = useSidebar();
const currentPath = $derived(page.url.pathname);

let contentEl = $state<HTMLDivElement | null>(null);
let pillVisible = $state(false);

// Close after navigation commits — closing on click races the route
// transition and the sheet re-pops mid-render.
$effect(() => {
  void currentPath;
  sb.setOpenMobile(false);
});
</script>

<Sidebar collapsible="offcanvas">
  <SidebarHeader>
    <div class="flex items-start justify-between gap-2 px-2 py-1">
      <a href="/admin" class="flex items-center gap-2">
        <img
          src="/favicon.ico"
          alt=""
          width="36"
          height="36"
          class="rounded-xl"
        />
        <span class="flex flex-col leading-tight">
          <span class="font-display text-lg font-extrabold text-brand-navy dark:text-white">
            {SITE_NAME}
          </span>
          <span class="text-[11px] font-semibold uppercase tracking-wide text-primary">
            Admin
          </span>
        </span>
      </a>
      <Button
        size="icon"
        variant="ghost"
        class="size-10 rounded-2xl"
        aria-label="Tutup menu"
        onclick={sb.toggleSidebar}
        pointer
      >
        <AlignRightIcon />
      </Button>
    </div>
  </SidebarHeader>

  <SidebarContent bind:ref={contentEl} class="relative whitespace-nowrap">
    <SidebarActiveIndicator
      container={contentEl}
      activeKey={currentPath}
      bind:visible={pillVisible}
      class="bg-pastel-green border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)] dark:bg-green-500/20"
    />
    {#each ADMIN_SIDEBAR_GROUPS as group (group.title)}
      <SidebarGroup>
        <SidebarGroupLabel class="text-xs font-extrabold tracking-widest uppercase">
          {group.title}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            {#each group.items as item (item.name)}
              {@const isActive = !!item.path && currentPath === item.path}
              <SidebarMenuItem>
                <SidebarMenuButton
                  {isActive}
                  class={cn(
                    itemBase,
                    isActive && activeText,
                    isActive && !pillVisible && activeFallback,
                  )}
                >
                  {#snippet child({ props })}
                    {#if item.path}
                      <a {...props} href={item.path}>
                        <item.icon /> {item.name}
                      </a>
                    {:else}
                      <div
                        {...props}
                        class={cn(props.class as string, 'text-muted-foreground')}
                      >
                        <item.icon /> {item.name}
                        <span class="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold">
                          Segera
                        </span>
                      </div>
                    {/if}
                  {/snippet}
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    {/each}
  </SidebarContent>

  <SidebarFooter>
    <p class="text-muted-foreground pb-1 text-center text-[11px] font-semibold tracking-wide">
      V1.1.2
    </p>
  </SidebarFooter>
</Sidebar>
