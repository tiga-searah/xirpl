<script lang="ts">
import {
  AlignRightIcon,
  CalendarDaysIcon,
  ClipboardListIcon,
  HomeIcon,
  ScrollTextIcon,
} from '@lucide/svelte';
import { SITE_NAME } from '@xirpl/shared';
import { page } from '$app/state';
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
import { cn } from '#lib/utils.ts';

const bars = [
  {
    title: 'Menu',
    items: [
      { name: 'Beranda', icon: HomeIcon, path: '/admin' },
      { name: 'Kebiasaan', icon: ScrollTextIcon, path: '/admin/habit' },
      { name: 'Jadwal Pelajaran', icon: CalendarDaysIcon, path: undefined },
      { name: 'Jadwal Piket', icon: ClipboardListIcon, path: undefined },
    ],
  },
] as const;

const activeClass =
  'bg-pastel-green border-brand-blue/50 text-brand-blue shadow-[0_3px_0_0_var(--duo-shade)] hover:bg-pastel-green hover:text-brand-blue dark:bg-green-500/20 dark:text-green-300';

const itemBase =
  'h-11 rounded-2xl border-2 border-transparent text-base font-extrabold';

const sb = useSidebar();
const currentPath = $derived(page.url.pathname);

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

  <SidebarContent class="whitespace-nowrap">
    {#each bars as group (group.title)}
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
                  class={cn(itemBase, isActive && activeClass)}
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
